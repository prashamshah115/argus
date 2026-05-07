import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

// ---------------------------------------------------------------------------
// Mock all dependencies — no real Supabase, Together AI, or ClickHouse calls
// vi.mock factories are hoisted and CANNOT reference top-level variables.
// We import the mocked modules afterward to access the mock functions.
// ---------------------------------------------------------------------------

vi.mock('@api/auth', () => ({
  requireAuth: vi.fn(async (c: { set: (k: string, v: string) => void }, next: () => Promise<void>) => {
    c.set('userId', 'test-user-id');
    return next();
  }),
}));

vi.mock('@api/agent/settings-store', () => ({
  snapshot: vi.fn().mockResolvedValue({
    selectedModelId: null,
    systemPromptOverride: null,
    hasApiKey: false,
  }),
  setApiKey: vi.fn().mockResolvedValue({
    selectedModelId: null,
    systemPromptOverride: null,
    hasApiKey: true,
  }),
  clearApiKey: vi.fn().mockResolvedValue({
    selectedModelId: null,
    systemPromptOverride: null,
    hasApiKey: false,
  }),
  setSelectedModel: vi.fn().mockResolvedValue({
    selectedModelId: 'new-model-id',
    systemPromptOverride: null,
    hasApiKey: false,
  }),
  setSystemPrompt: vi.fn().mockResolvedValue({
    selectedModelId: null,
    systemPromptOverride: 'Be concise.',
    hasApiKey: false,
  }),
}));

vi.mock('@api/agent/models-catalog', () => ({
  listModels: vi.fn().mockResolvedValue([
    { id: 'Qwen/Qwen2.5-72B-Instruct-Turbo', name: 'Qwen 2.5 72B', toolCall: true },
  ]),
  refreshModels: vi.fn().mockResolvedValue([
    { id: 'Qwen/Qwen2.5-72B-Instruct-Turbo', name: 'Qwen 2.5 72B', toolCall: true },
  ]),
}));

vi.mock('@api/agent/chat-orchestrator', () => ({
  runChat: vi.fn().mockImplementation(
    async ({ send, sessionId }: {
      send: (event: { sessionId: string; type: string; [k: string]: unknown }) => void;
      sessionId: string;
    }) => {
      send({ sessionId, type: 'text', delta: 'Hello from mock' });
      send({ sessionId, type: 'done' });
    },
  ),
}));

vi.mock('@api/client', () => ({
  getClient: vi.fn().mockReturnValue({}),
}));

// Import mocked modules AFTER vi.mock declarations
import { mountAgentRoutes } from '@api/routes/agent';
import { requireAuth } from '@api/auth';
import { snapshot, setApiKey } from '@api/agent/settings-store';
import { listModels } from '@api/agent/models-catalog';
import { runChat } from '@api/agent/chat-orchestrator';

// ---------------------------------------------------------------------------
// App builder
// ---------------------------------------------------------------------------

function buildAgentApp() {
  const app = new Hono();
  mountAgentRoutes(app);
  return app;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('agent routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Re-apply defaults after clearAllMocks
    vi.mocked(requireAuth).mockImplementation(async (c, next) => {
      (c as { set: (k: string, v: string) => void }).set('userId', 'test-user-id');
      return next();
    });

    vi.mocked(snapshot).mockResolvedValue({
      selectedModelId: null,
      systemPromptOverride: null,
      hasApiKey: false,
    });

    vi.mocked(setApiKey).mockResolvedValue({
      selectedModelId: null,
      systemPromptOverride: null,
      hasApiKey: true,
    });

    vi.mocked(listModels).mockResolvedValue([
      { id: 'Qwen/Qwen2.5-72B-Instruct-Turbo', name: 'Qwen 2.5 72B', toolCall: true, family: 'qwen', contextLength: 32768, outputLimit: 4096, inputCostPer1M: 1.2, outputCostPer1M: 1.2 },
    ]);

    vi.mocked(runChat).mockImplementation(
      (async ({ send, sessionId }: {
        send: (event: { sessionId: string; type: string; [k: string]: unknown }) => void;
        sessionId: string;
      }) => {
        send({ sessionId, type: 'text', delta: 'Hello from mock' });
        send({ sessionId, type: 'done' });
      }) as never,
    );
  });

  describe('POST /api/agent/settings', () => {
    it('returns the settings snapshot', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/settings', { method: 'POST' });
      expect(res.status).toBe(200);
      const body = await res.json() as { hasApiKey: boolean };
      expect(body).toHaveProperty('hasApiKey');
      expect(vi.mocked(snapshot)).toHaveBeenCalledWith('test-user-id');
    });
  });

  describe('POST /api/agent/set-key', () => {
    it('returns updated snapshot when valid key provided', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/set-key', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ plain: 'sk-test-key' }),
      });
      expect(res.status).toBe(200);
      const body = await res.json() as { hasApiKey: boolean };
      expect(body.hasApiKey).toBe(true);
      expect(vi.mocked(setApiKey)).toHaveBeenCalledWith('test-user-id', 'sk-test-key');
    });

    it('returns 400 when plain is missing', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/set-key', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/agent/status', () => {
    it('returns { hasApiKey: boolean }', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/status', { method: 'POST' });
      expect(res.status).toBe(200);
      const body = await res.json() as { hasApiKey: boolean };
      expect(typeof body.hasApiKey).toBe('boolean');
    });
  });

  describe('POST /api/agent/models', () => {
    it('returns model list', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/models', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(200);
      const body = await res.json() as unknown[];
      expect(Array.isArray(body)).toBe(true);
      expect(body.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/agent/start', () => {
    it('returns text/event-stream content type', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'test-session-123',
          messages: [{ id: 'm1', role: 'user', content: 'hi', createdAt: Date.now() }],
          pageContext: { route: '/', pathname: '/', params: {} },
        }),
      });
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toContain('text/event-stream');
    });

    it('streams SSE events from orchestrator', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'stream-test-456',
          messages: [{ id: 'm1', role: 'user', content: 'hello', createdAt: Date.now() }],
          pageContext: { route: '/', pathname: '/', params: {} },
        }),
      });

      expect(res.status).toBe(200);

      // Read the body to verify SSE frames
      const text = await res.text();
      expect(text).toContain('data:');
      expect(text).toContain('"type"');
    });

    it('runChat is called with correct userId', async () => {
      const app = buildAgentApp();
      await app.request('/api/agent/start', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'userid-check-789',
          messages: [],
          pageContext: { route: '/', pathname: '/', params: {} },
        }),
      });

      // Wait a tick for async runChat to start
      await new Promise((r) => setTimeout(r, 10));
      expect(vi.mocked(runChat)).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'test-user-id' }),
      );
    });
  });

  describe('POST /api/agent/cancel', () => {
    it('returns ok: false when session not found', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId: 'nonexistent-session' }),
      });
      expect(res.status).toBe(200);
      const body = await res.json() as { ok: boolean };
      expect(body.ok).toBe(false);
    });

    it('returns 400 when sessionId is missing', async () => {
      const app = buildAgentApp();
      const res = await app.request('/api/agent/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(400);
    });
  });

  describe('auth middleware', () => {
    it('calls requireAuth on agent routes', async () => {
      const app = buildAgentApp();
      await app.request('/api/agent/settings', { method: 'POST' });
      expect(vi.mocked(requireAuth)).toHaveBeenCalled();
    });

    it('returns 401 when requireAuth rejects (simulated)', async () => {
      vi.mocked(requireAuth).mockImplementationOnce(async (c) => {
        return (c as { json: (body: unknown, status: number) => Response }).json({ error: 'unauthorized' }, 401);
      });

      const app = buildAgentApp();
      const res = await app.request('/api/agent/settings', { method: 'POST' });
      expect(res.status).toBe(401);
    });
  });
});
