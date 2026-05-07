import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Mock all external dependencies
// ---------------------------------------------------------------------------

vi.mock('@api/supabase', () => ({
  getServiceClient: vi.fn(),
}));

vi.mock('@api/agent/settings-store', () => ({
  getApiKey: vi.fn().mockResolvedValue('sk-test-api-key'),
  getSelectedModelId: vi.fn().mockResolvedValue(null),
  getSystemPromptOverride: vi.fn().mockResolvedValue(null),
}));

vi.mock('@api/agent/together-client', () => ({
  streamChatCompletion: vi.fn().mockResolvedValue({
    contentText: 'Hello from the assistant',
    toolCalls: [],
    finishReason: 'stop',
    suppressedTextDeltas: false,
  }),
}));

vi.mock('@api/agent/tools', () => ({
  TOOL_DEFS: [],
  executeToolCall: vi.fn(),
  ToolExecutionError: class ToolExecutionError extends Error {},
}));

vi.mock('@api/agent/models-catalog', () => ({
  findModel: vi.fn().mockReturnValue({
    id: 'Qwen/Qwen2.5-72B-Instruct-Turbo',
    inputCostPer1M: 1.2,
    outputCostPer1M: 1.2,
  }),
}));

import { runChat } from '@api/agent/chat-orchestrator';
import { getServiceClient } from '@api/supabase';
import { getApiKey } from '@api/agent/settings-store';
import { streamChatCompletion } from '@api/agent/together-client';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeSignal(): AbortSignal {
  return new AbortController().signal;
}

function makeClient() {
  return {} as never;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('chat-orchestrator persistence', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(getApiKey).mockResolvedValue('sk-test-api-key');
    vi.mocked(streamChatCompletion).mockResolvedValue({
      contentText: 'Hello from the assistant',
      toolCalls: [],
      finishReason: 'stop',
      suppressedTextDeltas: false,
    });
  });

  // Build a deep eq chain that handles chains like:
  //   update().eq().eq()               — resolves at second eq
  //   update().eq().eq().is()          — resolves at .is()
  //   update().eq()                    — resolves at first eq (touch updated_at)
  // Strategy: each level is itself a thenable (Promise-like) AND has eq/is that
  // return the next level. This way awaiting any level resolves { error: null }.
  function makeDeepChain(): Record<string, unknown> {
    // level3 — deepest: is() resolves, and awaiting it also resolves
    const level3 = {
      is: vi.fn().mockResolvedValue({ error: null }),
      then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
    };
    // level2 — second eq: returns level3, itself awaitable
    const level2 = {
      eq: vi.fn().mockReturnValue(level3),
      is: vi.fn().mockResolvedValue({ error: null }),
      then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
    };
    // level1 — first eq after update(): returns level2, itself awaitable
    const level1 = {
      eq: vi.fn().mockReturnValue(level2),
      is: vi.fn().mockResolvedValue({ error: null }),
      then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
    };
    return level1;
  }

  function makeStandardSvc() {
    return {
      from: vi.fn().mockImplementation(() => ({
        upsert: vi.fn().mockResolvedValue({ error: null }),
        insert: vi.fn().mockResolvedValue({ error: null }),
        update: vi.fn().mockReturnValue(makeDeepChain()),
      })),
    };
  }

  it('inserts one user-message row before calling Together', async () => {
    const userInsertData: unknown[] = [];
    let fromCallIdx = 0;
    const svc = {
      from: vi.fn().mockImplementation(() => {
        fromCallIdx++;
        if (fromCallIdx === 2) {
          // Second from() call = user message insert
          return {
            insert: vi.fn().mockImplementation((data: unknown) => {
              userInsertData.push(data);
              return Promise.resolve({ error: null });
            }),
          };
        }
        return {
          upsert: vi.fn().mockResolvedValue({ error: null }),
          insert: vi.fn().mockResolvedValue({ error: null }),
          update: vi.fn().mockReturnValue(makeDeepChain()),
        };
      }),
    };
    vi.mocked(getServiceClient).mockReturnValue(svc as never);

    await runChat({
      userId: 'user-123',
      sessionId: 'session-abc',
      messages: [{ id: 'm1', role: 'user', content: 'What is AAPL?', createdAt: Date.now() }],
      pageContext: { route: '/', pathname: '/', params: {} },
      signal: makeSignal(),
      send: () => {},
      client: makeClient(),
    });

    expect(userInsertData[0]).toMatchObject({
      session_id: 'session-abc',
      user_id: 'user-123',
      role: 'user',
      content: { text: 'What is AAPL?' },
    });
  });

  it('inserts one assistant-message row after stream completes and sends done event', async () => {
    const insertedRows: unknown[] = [];
    const svc = {
      from: vi.fn().mockImplementation(() => ({
        upsert: vi.fn().mockResolvedValue({ error: null }),
        insert: vi.fn().mockImplementation((data: unknown) => {
          insertedRows.push(data);
          return Promise.resolve({ error: null });
        }),
        update: vi.fn().mockReturnValue(makeDeepChain()),
      })),
    };
    vi.mocked(getServiceClient).mockReturnValue(svc as never);

    const events: Array<{ type: string }> = [];
    await runChat({
      userId: 'user-123',
      sessionId: 'session-abc',
      messages: [{ id: 'm1', role: 'user', content: 'hello', createdAt: Date.now() }],
      pageContext: { route: '/', pathname: '/', params: {} },
      signal: makeSignal(),
      send: (ev) => events.push(ev as { type: string }),
      client: makeClient(),
    });

    expect(events.some((e) => e.type === 'done')).toBe(true);

    const inserts = insertedRows as Array<{ role: string }>;
    expect(inserts.some((r) => r.role === 'user')).toBe(true);
    expect(inserts.some((r) => r.role === 'assistant')).toBe(true);
  });

  it('sets session title from first user message when title is null', async () => {
    const updateArgs: unknown[] = [];
    const svc = {
      from: vi.fn().mockImplementation(() => ({
        upsert: vi.fn().mockResolvedValue({ error: null }),
        insert: vi.fn().mockResolvedValue({ error: null }),
        update: vi.fn().mockImplementation((data: unknown) => {
          updateArgs.push(data);
          return makeDeepChain();
        }),
      })),
    };
    vi.mocked(getServiceClient).mockReturnValue(svc as never);

    await runChat({
      userId: 'user-123',
      sessionId: 'session-abc',
      messages: [
        { id: 'm1', role: 'user', content: 'Tell me about AAPL earnings this quarter', createdAt: Date.now() },
      ],
      pageContext: { route: '/', pathname: '/', params: {} },
      signal: makeSignal(),
      send: () => {},
      client: makeClient(),
    });

    const titleUpdate = (updateArgs as Array<Record<string, unknown>>).find((c) => 'title' in c);
    expect(titleUpdate).toBeDefined();
    const title = titleUpdate?.['title'] as string;
    expect(typeof title).toBe('string');
    expect(title.length).toBeLessThanOrEqual(60);
    expect(title).toContain('AAPL');
  });

  it('sends NO_KEY error event when api key is missing', async () => {
    vi.mocked(getApiKey).mockResolvedValue(null);
    vi.mocked(getServiceClient).mockReturnValue(makeStandardSvc() as never);

    const events: Array<{ type: string; code?: string }> = [];
    await runChat({
      userId: 'user-123',
      sessionId: 'session-abc',
      messages: [{ id: 'm1', role: 'user', content: 'hello', createdAt: Date.now() }],
      pageContext: { route: '/', pathname: '/', params: {} },
      signal: makeSignal(),
      send: (ev) => events.push(ev as { type: string; code?: string }),
      client: makeClient(),
    });

    const errorEvent = events.find((e) => e.type === 'error' && e.code === 'NO_KEY');
    expect(errorEvent).toBeDefined();
  });
});
