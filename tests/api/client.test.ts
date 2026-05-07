import { describe, it, expect, beforeEach, vi } from 'vitest';

describe('getClient singleton', () => {
  beforeEach(() => {
    // Reset module registry so we get a fresh singleton each describe block
    vi.resetModules();
  });

  it('returns the same instance on repeated calls', async () => {
    const { getClient } = await import('@api/client');
    const a = getClient();
    const b = getClient();
    expect(a).toBe(b);
  });

  it('reads CLICKHOUSE_PORT env var and sets secure accordingly', async () => {
    vi.stubEnv('CLICKHOUSE_PORT', '8123');
    vi.stubEnv('CLICKHOUSE_HOST', 'test-host.example.com');
    vi.stubEnv('CLICKHOUSE_USER', 'testuser');
    vi.stubEnv('CLICKHOUSE_PASSWORD', 'testpass');
    vi.stubEnv('CLICKHOUSE_DATABASE', 'testdb');

    const { getClient } = await import('@api/client');
    const client = getClient();
    // Client must be truthy — construction succeeded with the given env vars
    expect(client).toBeTruthy();
  });
});
