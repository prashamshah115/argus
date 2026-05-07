import { describe, it, expect } from 'vitest';
import app from '@api/index';

describe('GET /api/health', () => {
  it('returns ok with timestamp', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = await res.json() as { ok: boolean; ts: number };
    expect(body.ok).toBe(true);
    expect(typeof body.ts).toBe('number');
  });
});
