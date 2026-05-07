import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Hono } from 'hono';

// ---------------------------------------------------------------------------
// Mock all external dependencies — no real Supabase calls
// ---------------------------------------------------------------------------

vi.mock('@api/auth', () => ({
  requireAuth: vi.fn(async (c: { set: (k: string, v: string) => void }, next: () => Promise<void>) => {
    c.set('userId', 'test-user-id');
    return next();
  }),
}));

vi.mock('@api/supabase', () => ({
  getRequestClient: vi.fn(),
  getServiceClient: vi.fn(),
}));

import { mountChatHistoryRoutes } from '@api/routes/chat-history';
import { requireAuth } from '@api/auth';
import { getRequestClient, getServiceClient } from '@api/supabase';

// ---------------------------------------------------------------------------
// Supabase mock builder helpers
// ---------------------------------------------------------------------------

type ChainOverrides = Record<string, unknown>;

function makeChain(overrides: ChainOverrides = {}) {
  const base = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockResolvedValue({ error: null }),
    upsert: vi.fn().mockResolvedValue({ error: null }),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    is: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
    ...overrides,
  };
  return base;
}

function makeMockSupabase(chainOverrides: ChainOverrides = {}) {
  const chain = makeChain(chainOverrides);
  return { from: vi.fn().mockReturnValue(chain) };
}

function buildApp() {
  const app = new Hono();
  mountChatHistoryRoutes(app);
  return app;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('chat-history routes', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.mocked(requireAuth).mockImplementation(async (c, next) => {
      (c as { set: (k: string, v: string) => void }).set('userId', 'test-user-id');
      return next();
    });
  });

  // ── GET /api/chat/sessions ─────────────────────────────────────────────

  describe('GET /api/chat/sessions', () => {
    it('returns a list of sessions for the user', async () => {
      const sessions = [
        { id: 's1', title: 'AAPL earnings', created_at: '2026-05-01T10:00:00Z', updated_at: '2026-05-01T10:30:00Z' },
        { id: 's2', title: null, created_at: '2026-05-02T09:00:00Z', updated_at: '2026-05-02T09:00:00Z' },
      ];
      const chain = makeChain({ order: vi.fn().mockResolvedValue({ data: sessions, error: null }) });
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn().mockReturnValue(chain) } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions', { method: 'GET' });
      expect(res.status).toBe(200);
      const body = await res.json() as { sessions: unknown[] };
      expect(body.sessions).toHaveLength(2);
      expect(body.sessions[0]).toHaveProperty('id', 's1');
    });

    it('returns empty list when user has no sessions', async () => {
      const chain = makeChain({ order: vi.fn().mockResolvedValue({ data: [], error: null }) });
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn().mockReturnValue(chain) } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions', { method: 'GET' });
      expect(res.status).toBe(200);
      const body = await res.json() as { sessions: unknown[] };
      expect(body.sessions).toHaveLength(0);
    });

    it('returns 401 when auth fails', async () => {
      vi.mocked(requireAuth).mockImplementationOnce(async (c) => {
        return (c as { json: (b: unknown, s: number) => Response }).json({ error: 'unauthorized' }, 401);
      });
      const app = buildApp();
      const res = await app.request('/api/chat/sessions', { method: 'GET' });
      expect(res.status).toBe(401);
    });
  });

  // ── POST /api/chat/sessions ────────────────────────────────────────────

  describe('POST /api/chat/sessions', () => {
    it('creates a session and returns its id', async () => {
      const chain = makeChain({ insert: vi.fn().mockResolvedValue({ error: null }) });
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn().mockReturnValue(chain) } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions', { method: 'POST' });
      expect(res.status).toBe(200);
      const body = await res.json() as { id: string };
      expect(typeof body.id).toBe('string');
      expect(body.id.length).toBeGreaterThan(0);
    });

    it('returns 401 when auth fails', async () => {
      vi.mocked(requireAuth).mockImplementationOnce(async (c) => {
        return (c as { json: (b: unknown, s: number) => Response }).json({ error: 'unauthorized' }, 401);
      });
      const app = buildApp();
      const res = await app.request('/api/chat/sessions', { method: 'POST' });
      expect(res.status).toBe(401);
    });
  });

  // ── GET /api/chat/sessions/:id ─────────────────────────────────────────

  describe('GET /api/chat/sessions/:id', () => {
    it('returns session and messages when found', async () => {
      const sessionRow = {
        id: 's1',
        title: 'AAPL',
        created_at: '2026-05-01T10:00:00Z',
        updated_at: '2026-05-01T10:30:00Z',
      };
      const messageRows = [
        { id: 'm1', role: 'user', content: { text: 'hello' }, created_at: '2026-05-01T10:01:00Z' },
        {
          id: 'm2',
          role: 'assistant',
          content: { events: [{ sessionId: 's1', type: 'text', delta: 'hi' }] },
          created_at: '2026-05-01T10:02:00Z',
        },
      ];

      let callCount = 0;
      vi.mocked(getRequestClient).mockReturnValue({
        from: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount === 1) {
            // Session query
            return makeChain({
              maybeSingle: vi.fn().mockResolvedValue({ data: sessionRow, error: null }),
            });
          }
          // Messages query
          return makeChain({
            order: vi.fn().mockResolvedValue({ data: messageRows, error: null }),
          });
        }),
      } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', { method: 'GET' });
      expect(res.status).toBe(200);
      const body = await res.json() as { session: unknown; messages: unknown[] };
      expect(body.session).toHaveProperty('id', 's1');
      expect(body.messages).toHaveLength(2);
    });

    it('returns 404 when session not found', async () => {
      vi.mocked(getRequestClient).mockReturnValue({
        from: vi.fn().mockReturnValue(makeChain({
          maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
        })),
      } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions/nonexistent', { method: 'GET' });
      expect(res.status).toBe(404);
    });
  });

  // ── PATCH /api/chat/sessions/:id ───────────────────────────────────────

  describe('PATCH /api/chat/sessions/:id', () => {
    it('renames session and returns ok: true', async () => {
      // Build a chain where update().eq().eq() resolves correctly
      const eqInner = vi.fn().mockResolvedValue({ error: null });
      const eqOuter = vi.fn().mockReturnValue({ eq: eqInner });
      const updateFn = vi.fn().mockReturnValue({ eq: eqOuter });
      const svcChain = { update: updateFn };
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn() } as never);
      vi.mocked(getServiceClient).mockReturnValue({ from: vi.fn().mockReturnValue(svcChain) } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'New title' }),
      });
      expect(res.status).toBe(200);
      const body = await res.json() as { ok: boolean };
      expect(body.ok).toBe(true);
    });

    it('returns 400 when title is missing', async () => {
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn() } as never);
      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(res.status).toBe(400);
    });

    it('returns 400 when body is invalid JSON', async () => {
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn() } as never);
      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: 'not-json',
      });
      expect(res.status).toBe(400);
    });
  });

  // ── DELETE /api/chat/sessions/:id ─────────────────────────────────────

  describe('DELETE /api/chat/sessions/:id', () => {
    it('deletes session and returns ok: true', async () => {
      const chain = makeChain({
        eq: vi.fn().mockReturnThis(),
        delete: vi.fn().mockReturnThis(),
      });
      // Override the final eq to resolve
      chain.eq.mockReturnValueOnce(chain).mockReturnValueOnce({ ...chain, then: undefined, error: null } as never);
      vi.mocked(getRequestClient).mockReturnValue({
        from: vi.fn().mockReturnValue(
          makeChain({
            delete: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis().mockReturnThis(),
          }),
        ),
      } as never);

      // Simplest approach: mock the full chain termination
      const delChain = {
        delete: vi.fn().mockReturnThis(),
        eq: vi.fn().mockResolvedValue({ error: null }),
      };
      // First eq returns this, second eq resolves
      delChain.eq
        .mockReturnValueOnce(delChain)
        .mockResolvedValueOnce({ error: null });
      vi.mocked(getRequestClient).mockReturnValue({ from: vi.fn().mockReturnValue(delChain) } as never);

      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', { method: 'DELETE' });
      expect(res.status).toBe(200);
      const body = await res.json() as { ok: boolean };
      expect(body.ok).toBe(true);
    });

    it('returns 401 when auth fails', async () => {
      vi.mocked(requireAuth).mockImplementationOnce(async (c) => {
        return (c as { json: (b: unknown, s: number) => Response }).json({ error: 'unauthorized' }, 401);
      });
      const app = buildApp();
      const res = await app.request('/api/chat/sessions/s1', { method: 'DELETE' });
      expect(res.status).toBe(401);
    });
  });
});
