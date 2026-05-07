/**
 * Tests for src/lib/agent.ts
 *
 * Covers:
 *  1. Web mode: SSE frame parsing — single frame dispatched correctly
 *  2. Web mode: multiple frames buffered across reads
 *  3. Web mode: cancel aborts fetch and notifies server
 *  4. Web mode: error frame propagated to listener
 *  5. Electron mode: streamChat delegates to window.argus IPC
 *  6. Legacy startChat() throws in web mode
 *  7. Legacy subscribeToChatStream() throws in web mode
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ChatStreamEvent, StartChatRequest } from '@/types/agent';

// ---------------------------------------------------------------------------
// Helpers to build SSE wire format
// ---------------------------------------------------------------------------

function sseFrame(event: ChatStreamEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

function buildStream(frames: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(ctrl) {
      if (i < frames.length) {
        ctrl.enqueue(encoder.encode(frames[i++]));
      } else {
        ctrl.close();
      }
    },
  });
}

// ---------------------------------------------------------------------------
// Minimal StartChatRequest fixture
// ---------------------------------------------------------------------------

const REQ: StartChatRequest = {
  sessionId: 'sess-001',
  messages: [],
  pageContext: { route: '/', pathname: '/', params: {} },
};

// ---------------------------------------------------------------------------
// Because agent.ts reads import.meta.env.VITE_TARGET at module load time, we
// test via dynamic import with the env stubbed via vi.stubEnv — but vitest
// doesn't re-execute the module per test. Instead we isolate by importing the
// internal helpers directly through the module's public exports, and we stub
// the global `fetch` as needed.
//
// For mode switching we use vi.doMock + dynamic import inside each describe
// block that needs a specific TARGET value.
// ---------------------------------------------------------------------------

describe('web mode — SSE streaming', () => {
  const SESSION_ID = 'sess-web-001';

  const mockReq: StartChatRequest = {
    sessionId: SESSION_ID,
    messages: [],
    pageContext: { route: '/', pathname: '/', params: {} },
  };

  beforeEach(() => {
    vi.resetModules();
    // Stub VITE_TARGET so the freshly imported module sees 'web'.
    vi.stubEnv('VITE_TARGET', 'web');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('dispatches a single SSE frame to the listener', async () => {
    const doneEvent: ChatStreamEvent = { sessionId: SESSION_ID, type: 'done' };
    const stream = buildStream([sseFrame(doneEvent)]);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: (_name: string) => SESSION_ID },
      body: stream,
    } as unknown as Response);
    vi.stubGlobal('fetch', mockFetch);

    const { streamChat } = await import('@/lib/agent');
    const received: ChatStreamEvent[] = [];
    const handle = await streamChat(mockReq, (ev) => received.push(ev));

    // Allow the background reader to finish
    await new Promise((r) => setTimeout(r, 20));

    expect(handle.sessionId).toBe(SESSION_ID);
    expect(received).toHaveLength(1);
    expect(received[0]).toEqual(doneEvent);
  });

  it('handles multiple frames buffered across reads', async () => {
    const sid = SESSION_ID;
    const textEvent: ChatStreamEvent = { sessionId: sid, type: 'text', delta: 'hello' };
    const doneEvent: ChatStreamEvent = { sessionId: sid, type: 'done' };

    // Split the two frames across two separate read() calls.
    const frame1 = sseFrame(textEvent);
    const frame2 = sseFrame(doneEvent);
    // Deliver frame1 in parts to exercise buffering across reads.
    const half = Math.floor(frame1.length / 2);
    const chunks = [frame1.slice(0, half), frame1.slice(half), frame2];
    const stream = buildStream(chunks);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: (_name: string) => sid },
      body: stream,
    } as unknown as Response);
    vi.stubGlobal('fetch', mockFetch);

    const { streamChat } = await import('@/lib/agent');
    const received: ChatStreamEvent[] = [];
    await streamChat({ ...mockReq, sessionId: sid }, (ev) => received.push(ev));

    await new Promise((r) => setTimeout(r, 20));

    expect(received).toHaveLength(2);
    expect(received[0]).toEqual(textEvent);
    expect(received[1]).toEqual(doneEvent);
  });

  it('propagates an error frame to the listener', async () => {
    const sid = SESSION_ID;
    const errorEvent: ChatStreamEvent = { sessionId: sid, type: 'error', message: 'boom' };
    const stream = buildStream([sseFrame(errorEvent)]);

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: (_name: string) => sid },
      body: stream,
    } as unknown as Response);
    vi.stubGlobal('fetch', mockFetch);

    const { streamChat } = await import('@/lib/agent');
    const received: ChatStreamEvent[] = [];
    await streamChat({ ...mockReq, sessionId: sid }, (ev) => received.push(ev));

    await new Promise((r) => setTimeout(r, 20));

    expect(received).toHaveLength(1);
    const ev = received[0];
    expect(ev?.type).toBe('error');
    if (ev?.type === 'error') {
      expect(ev.message).toBe('boom');
    }
  });

  it('cancel() aborts fetch and sends a cancel POST to the server', async () => {
    // Infinite stream — never closes on its own.
    const stream = new ReadableStream<Uint8Array>({
      pull() { /* stays open */ },
    });

    const captured: { signal: AbortSignal | null } = { signal: null };
    const mockFetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (String(url).includes('/start')) {
        captured.signal = (init?.signal as AbortSignal) ?? null;
        return Promise.resolve({
          ok: true,
          headers: { get: (_name: string) => SESSION_ID },
          body: stream,
        } as unknown as Response);
      }
      // Cancel endpoint
      return Promise.resolve({ ok: true } as Response);
    });
    vi.stubGlobal('fetch', mockFetch);

    const { streamChat } = await import('@/lib/agent');
    const handle = await streamChat({ ...mockReq, sessionId: SESSION_ID }, () => {});

    expect(captured.signal?.aborted).toBe(false);
    handle.cancel();
    expect(captured.signal?.aborted).toBe(true);

    // Should have fired a cancel POST
    await new Promise((r) => setTimeout(r, 10));
    const calls = mockFetch.mock.calls as unknown[][];
    const cancelCall = calls.find((args) => String(args[0]).includes('/cancel'));
    expect(cancelCall).toBeDefined();
  });

  it('throws when the server returns a non-ok response', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: () => Promise.resolve('Unauthorized'),
      headers: { get: () => null },
    } as unknown as Response);
    vi.stubGlobal('fetch', mockFetch);

    const { streamChat } = await import('@/lib/agent');
    await expect(
      streamChat({ ...mockReq, sessionId: SESSION_ID }, () => {}),
    ).rejects.toThrow('401');
  });
});

describe('electron mode — delegation to window.argus', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_TARGET', 'electron');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('streamChat() calls window.argus.invoke and subscribe in electron mode', async () => {
    const SESSION_ID = 'sess-el-001';
    const doneEvent: ChatStreamEvent = { sessionId: SESSION_ID, type: 'done' };

    // Track the IPC subscribe listener so we can fire events into it.
    const capturedListeners: Array<(payload: unknown) => void> = [];
    const mockUnsubscribe = vi.fn();

    const mockArgus = {
      invoke: vi.fn().mockImplementation((channel: string) => {
        if (channel === 'argus:agent:start') {
          return Promise.resolve({ ok: true, sessionId: SESSION_ID });
        }
        if (channel === 'argus:agent:cancel') {
          return Promise.resolve({ ok: true });
        }
        return Promise.resolve(null);
      }),
      subscribe: vi.fn().mockImplementation(
        (_channel: string, listener: (payload: unknown) => void) => {
          capturedListeners.push(listener);
          return mockUnsubscribe;
        },
      ),
    };

    vi.stubGlobal('window', { argus: mockArgus });

    const { streamChat } = await import('@/lib/agent');
    const received: ChatStreamEvent[] = [];
    const handle = await streamChat({ ...REQ, sessionId: SESSION_ID }, (ev) => received.push(ev));

    // Simulate the main process emitting an event.
    capturedListeners[0]?.(doneEvent);

    expect(handle.sessionId).toBe(SESSION_ID);
    expect(received).toHaveLength(1);
    expect(received[0]).toEqual(doneEvent);
    expect(mockArgus.invoke).toHaveBeenCalledWith('argus:agent:start', expect.objectContaining({ sessionId: SESSION_ID }));
  });
});

describe('legacy API guards', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_TARGET', 'web');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('startChat() throws in web mode', async () => {
    const { startChat } = await import('@/lib/agent');
    await expect(startChat(REQ)).rejects.toThrow('electron-only');
  });

  it('subscribeToChatStream() throws in web mode', async () => {
    const { subscribeToChatStream } = await import('@/lib/agent');
    expect(() => subscribeToChatStream(() => {})).toThrow('electron-only');
  });
});
