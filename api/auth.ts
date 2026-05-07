import type { Context, Next } from 'hono';
import { getRequestClient } from './supabase.js';

/**
 * Hono middleware that extracts the authenticated Supabase user from the
 * request cookie and attaches `userId` to the Hono context.
 *
 * - Happy path: sets `c.set('userId', user.id)` and calls `next()`.
 * - Unauthenticated: returns 401 JSON `{ error: 'unauthorized' }`.
 *
 * Dev-mode pass-through:
 *   If `SUPABASE_URL` is not set, the middleware skips real auth and sets
 *   `userId = 'dev-user'`. This allows local development without a Supabase
 *   project. Remove this fallback in Phase 5 when auth is wired for real.
 *
 * TODO(phase-5): remove dev fallback — require valid Supabase session in all envs.
 */
export async function requireAuth(c: Context, next: Next): Promise<Response | void> {
  // Dev-mode fallback: SUPABASE_URL not set → pass through with a synthetic userId.
  if (!process.env['SUPABASE_URL']) {
    c.set('userId', 'dev-user');
    return next();
  }

  try {
    const supabase = getRequestClient(c);
    const { data: { user }, error } = await supabase.auth.getUser();

    if (error || !user) {
      return c.json({ error: 'unauthorized' }, 401);
    }

    c.set('userId', user.id);
    return next();
  } catch {
    return c.json({ error: 'unauthorized' }, 401);
  }
}
