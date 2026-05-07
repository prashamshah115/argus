import { describe, it, expect } from 'vitest';
import { toSSEFrame, createSSEStream } from '@api/sse';
import type { ChatStreamEvent } from '@/types/agent';

describe('toSSEFrame', () => {
  it('formats a text event correctly', () => {
    const event: ChatStreamEvent = { sessionId: 'sess-1', type: 'text', delta: 'hello' };
    const frame = toSSEFrame(event);
    expect(frame).toBe(`data: ${JSON.stringify(event)}\n\n`);
  });

  it('formats a done event correctly', () => {
    const event: ChatStreamEvent = { sessionId: 'sess-1', type: 'done' };
    const frame = toSSEFrame(event);
    expect(frame.startsWith('data: ')).toBe(true);
    expect(frame.endsWith('\n\n')).toBe(true);
    const parsed = JSON.parse(frame.slice('data: '.length).trimEnd()) as ChatStreamEvent;
    expect(parsed.type).toBe('done');
  });

  it('formats an error event correctly', () => {
    const event: ChatStreamEvent = { sessionId: 's', type: 'error', message: 'oops', code: 'NO_KEY' };
    const frame = toSSEFrame(event);
    const parsed = JSON.parse(frame.slice('data: '.length).trimEnd()) as ChatStreamEvent;
    expect(parsed.type).toBe('error');
    if (parsed.type === 'error') {
      expect(parsed.message).toBe('oops');
      expect(parsed.code).toBe('NO_KEY');
    }
  });

  it('each frame ends with double newline', () => {
    const events: ChatStreamEvent[] = [
      { sessionId: 's', type: 'text', delta: 'a' },
      { sessionId: 's', type: 'done' },
    ];
    for (const e of events) {
      expect(toSSEFrame(e)).toMatch(/\n\n$/);
    }
  });
});

describe('createSSEStream', () => {
  async function readAll(stream: ReadableStream<Uint8Array>): Promise<string> {
    const decoder = new TextDecoder();
    let result = '';
    const reader = stream.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result += decoder.decode(value, { stream: true });
    }
    return result;
  }

  it('streams events as SSE frames', async () => {
    const { stream, send, close } = createSSEStream();

    const event1: ChatStreamEvent = { sessionId: 's', type: 'text', delta: 'hi' };
    const event2: ChatStreamEvent = { sessionId: 's', type: 'done' };

    send(event1);
    send(event2);
    close();

    const result = await readAll(stream);
    expect(result).toContain(`data: ${JSON.stringify(event1)}\n\n`);
    expect(result).toContain(`data: ${JSON.stringify(event2)}\n\n`);
  });

  it('close() terminates the stream', async () => {
    const { stream, close } = createSSEStream();
    close();
    const result = await readAll(stream);
    expect(result).toBe('');
  });

  it('send() after close() is a no-op', () => {
    const { send, close } = createSSEStream();
    close();
    // Should not throw
    expect(() => send({ sessionId: 's', type: 'done' })).not.toThrow();
  });

  it('close() is idempotent', () => {
    const { close } = createSSEStream();
    expect(() => {
      close();
      close();
      close();
    }).not.toThrow();
  });
});
