import type { Context, Next } from 'hono';
import { getRequestClient } from './supabase.js';

let _warnedOnce = false;

/**
 * Hono middleware that extracts the authenticated Supabase user from the
 * request cookie and attaches `userId` to the Hono context.
 *
 * - Happy path: sets `c.set('userId', user.id)` and calls `next()`.
 * - Unauthenticated: returns 401 JSON `{ error: 'unauthorized' }`.
 * - No Supabase config: logs a warning once and returns 401. This makes
 *   misconfiguration explicit rather than silently allowing all requests.
 */
export async function requireAuth(c: Context, next: Next): Promise<Response | void> {
  if (!process.env['SUPABASE_URL']) {
    if (!_warnedOnce) {
      // eslint-disable-next-line no-console
      console.warn('[auth] SUPABASE_URL not set — all authenticated routes will 401');
      _warnedOnce = true;
    }
    return c.json({ error: 'unauthorized' }, 401);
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
