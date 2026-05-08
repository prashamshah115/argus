/**
 * Tests for the unified /api/invoke dispatcher.
 *
 * Covers:
 *   1. Unknown channel → 400 { error: 'unknown_channel' }
 *   2. Valid channel + mocked handler → 200 with payload
 *   3. Handler throws → 500 with sanitized error
 *   4. Invalid JSON body → 400 { error: 'invalid_json' }
 *   5. Missing channel field → 400 { error: 'unknown_channel' }
 *   6. Null result from handler → 200 with null
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as sdk from '@dataplat/sdk';
import { createInvokeRoute } from '@api/invoke';
import { requireAuth } from '@api/auth';
import { Hono } from 'hono';

// Mock the SDK so no real ClickHouse connection is attempted.
vi.mock('@dataplat/sdk', async (orig) => {
  const actual = await orig<typeof sdk>();
  return {
    ...actual,
    getOHLCV: vi.fn(),
    getMarketBreadth: vi.fn(),
    getCryptoSymbols: vi.fn(),
    getSchema: vi.fn(),
    rawQuery: vi.fn(),
  };
});

vi.mock('@api/auth', () => ({
  requireAuth: vi.fn(async (c: { set: (k: string, v: string) => void }, next: () => Promise<void>) => {
    c.set('userId', 'test-user-id');
    return next();
  }),
}));

// Mock the client singleton.
const mockPing = vi.fn();
vi.mock('@api/client', () => ({
  getClient: vi.fn(() => ({ ping: mockPing })),
}));

// Build a minimal Hono app with the invoke route mounted.
function buildApp(): Hono {
  const app = new Hono();
  app.route('/api/invoke', createInvokeRoute());
  return app;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(requireAuth).mockImplementation(async (c, next) => {
    (c as { set: (k: string, v: string) => void }).set('userId', 'test-user-id');
    return next();
  });
  // Reset handler cache between tests (module-level singleton in invoke.ts).
  // We do this by re-importing the module fresh or resetting via mock.
  // Since the singleton is scoped to the module, clearing mocks is sufficient
  // because getClient() itself is mocked per-test via vi.clearAllMocks().
});

describe('POST /api/invoke — dispatcher', () => {
  it('returns 401 when auth fails', async () => {
    vi.mocked(requireAuth).mockImplementationOnce(async (c) => {
      return (c as { json: (b: unknown, s: number) => Response }).json({ error: 'unauthorized' }, 401);
    });

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:status:ping', params: null }),
    });

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'unauthorized' });
  });

  // ── 1. Unknown channel → 400 ──────────────────────────────────────────────
  it('returns 400 for an unknown channel', async () => {
    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'not-a-real-channel', params: null }),
    });

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string; channel: unknown };
    expect(body.error).toBe('unknown_channel');
    expect(body.channel).toBe('not-a-real-channel');
  });

  it('returns 400 when channel has argus: prefix but is not registered', async () => {
    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:nonexistent:action', params: null }),
    });

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe('unknown_channel');
  });

  // ── 2. Valid channel + mocked handler → 200 ───────────────────────────────
  it('dispatches argus:ohlcv:get and returns handler result', async () => {
    const fakeData = [{ date: '2024-01-02', close: 185.2 }];
    vi.mocked(sdk.getOHLCV).mockResolvedValue(fakeData as never);

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:ohlcv:get', params: { ticker: 'AAPL' } }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(fakeData);
    expect(sdk.getOHLCV).toHaveBeenCalledOnce();
  });

  it('dispatches argus:status:ping and returns ping result', async () => {
    mockPing.mockResolvedValue(true);

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:status:ping', params: null }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toBe(true);
    expect(mockPing).toHaveBeenCalledOnce();
  });

  it('dispatches argus:crypto:symbols (no-param handler) and returns result', async () => {
    vi.mocked(sdk.getCryptoSymbols).mockResolvedValue(['BTC', 'ETH'] as never);

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:crypto:symbols', params: null }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(['BTC', 'ETH']);
  });

  it('blocks raw SQL from the browser dispatcher', async () => {
    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:sql:query', params: { sql: 'select 1' } }),
    });

    expect(res.status).toBe(403);
    const body = await res.json() as { error: string; channel: string };
    expect(body.error).toBe('forbidden_channel');
    expect(body.channel).toBe('argus:sql:query');
    expect(sdk.rawQuery).not.toHaveBeenCalled();
  });

  // ── 3. Handler throws → 500 with sanitized error ──────────────────────────
  it('returns 500 with sanitized message when handler throws', async () => {
    vi.mocked(sdk.getOHLCV).mockRejectedValue(new Error('ClickHouse connection refused'));

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:ohlcv:get', params: { ticker: 'AAPL' } }),
    });

    expect(res.status).toBe(500);
    const body = await res.json() as { error: string; message: string; channel: string };
    expect(body.error).toBe('handler_error');
    expect(body.channel).toBe('argus:ohlcv:get');
    expect(body.message).toBe('ClickHouse connection refused');
  });

  it('returns 500 with "unknown error" for non-Error throws', async () => {
    vi.mocked(sdk.getOHLCV).mockRejectedValue('raw string error');

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:ohlcv:get', params: { ticker: 'AAPL' } }),
    });

    expect(res.status).toBe(500);
    const body = await res.json() as { error: string; message: string };
    expect(body.error).toBe('handler_error');
    expect(body.message).toBe('unknown error');
  });

  // ── 4. Invalid JSON → 400 ─────────────────────────────────────────────────
  it('returns 400 for invalid JSON body', async () => {
    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: 'not valid json{{{',
    });

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe('invalid_json');
  });

  // ── 5. Missing channel field → 400 ───────────────────────────────────────
  it('returns 400 when channel field is missing', async () => {
    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ params: { ticker: 'AAPL' } }),
    });

    expect(res.status).toBe(400);
    const body = await res.json() as { error: string };
    expect(body.error).toBe('unknown_channel');
  });

  // ── 6. Null result → 200 null ─────────────────────────────────────────────
  it('returns 200 null when handler resolves to undefined/null', async () => {
    vi.mocked(sdk.getSchema).mockResolvedValue(undefined as never);

    const app = buildApp();
    const res = await app.request('/api/invoke', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ channel: 'argus:sql:schema', params: null }),
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toBeNull();
  });
});
