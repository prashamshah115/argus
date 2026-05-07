import { describe, it, expect, vi, afterEach } from 'vitest';
import { Hono } from 'hono';

afterEach(() => {
  vi.resetModules();
  delete process.env['SUPABASE_URL'];
  delete process.env['SUPABASE_ANON_KEY'];
});

describe('requireAuth middleware', () => {
  it('dev-mode: passes through with userId=dev-user when SUPABASE_URL is unset', async () => {
    delete process.env['SUPABASE_URL'];

    const { requireAuth } = await import('@api/auth');
    const app = new Hono();
    app.use('/protected', requireAuth);
    app.get('/protected', (c) => c.json({ userId: c.get('userId' as never) }));

    const res = await app.request('/protected');
    expect(res.status).toBe(200);
    const body = await res.json() as { userId: string };
    expect(body.userId).toBe('dev-user');
  });

  it('returns 401 when Supabase returns null user', async () => {
    process.env['SUPABASE_URL'] = 'https://fake.supabase.co';
    process.env['SUPABASE_ANON_KEY'] = 'fake-anon-key';

    vi.doMock('@api/supabase', () => ({
      getRequestClient: () => ({
        auth: {
          getUser: async () => ({ data: { user: null }, error: null }),
        },
      }),
      getServiceClient: vi.fn(),
    }));

    const { requireAuth } = await import('@api/auth');
    const app = new Hono();
    app.use('/protected', requireAuth);
    app.get('/protected', (c) => c.json({ userId: c.get('userId' as never) }));

    const res = await app.request('/protected');
    expect(res.status).toBe(401);
    const body = await res.json() as { error: string };
    expect(body.error).toBe('unauthorized');
  });

  it('sets userId in context when Supabase returns a valid user', async () => {
    process.env['SUPABASE_URL'] = 'https://fake.supabase.co';
    process.env['SUPABASE_ANON_KEY'] = 'fake-anon-key';

    vi.doMock('@api/supabase', () => ({
      getRequestClient: () => ({
        auth: {
          getUser: async () => ({
            data: { user: { id: 'user-uuid-123' } },
            error: null,
          }),
        },
      }),
      getServiceClient: vi.fn(),
    }));

    const { requireAuth } = await import('@api/auth');
    const app = new Hono();
    app.use('/protected', requireAuth);
    app.get('/protected', (c) => c.json({ userId: c.get('userId' as never) }));

    const res = await app.request('/protected');
    expect(res.status).toBe(200);
    const body = await res.json() as { userId: string };
    expect(body.userId).toBe('user-uuid-123');
  });

  it('returns 401 when Supabase returns an error', async () => {
    process.env['SUPABASE_URL'] = 'https://fake.supabase.co';
    process.env['SUPABASE_ANON_KEY'] = 'fake-anon-key';

    vi.doMock('@api/supabase', () => ({
      getRequestClient: () => ({
        auth: {
          getUser: async () => ({
            data: { user: null },
            error: new Error('JWT expired'),
          }),
        },
      }),
      getServiceClient: vi.fn(),
    }));

    const { requireAuth } = await import('@api/auth');
    const app = new Hono();
    app.use('/protected', requireAuth);
    app.get('/protected', (c) => c.json({ userId: c.get('userId' as never) }));

    const res = await app.request('/protected');
    expect(res.status).toBe(401);
  });
});
