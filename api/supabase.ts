import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import type { Context } from 'hono';

// ---------------------------------------------------------------------------
// Service-role client (admin, bypasses RLS)
// ---------------------------------------------------------------------------

let _serviceClient: SupabaseClient | null = null;

/**
 * Returns a Supabase client authenticated with the service role key.
 * This bypasses RLS — use ONLY for server-side operations (encryption/decryption,
 * admin queries) that must not be gated by per-user policies.
 *
 * If SUPABASE_URL is not set (e.g. dev without Supabase configured), returns a
 * proxy that throws "Supabase not configured" on any actual operation, so
 * imports don't crash at module load time.
 */
export function getServiceClient(): SupabaseClient {
  if (_serviceClient) return _serviceClient;

  const url = process.env['SUPABASE_URL'];
  const key = process.env['SUPABASE_SERVICE_ROLE_KEY'];

  if (!url || !key) {
    // Return a proxy that throws on use — safe to import without env vars set.
    return new Proxy({} as SupabaseClient, {
      get(_target, prop) {
        if (prop === 'then') return undefined; // prevent accidental thenable treatment
        return () => {
          throw new Error('Supabase not configured (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing)');
        };
      },
    });
  }

  _serviceClient = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _serviceClient;
}

// ---------------------------------------------------------------------------
// Request-scoped client (respects RLS via user's JWT from cookie)
// ---------------------------------------------------------------------------

/**
 * Returns a Supabase client scoped to the current HTTP request.
 * Reads the auth cookie from `c.req.header('cookie')` and writes
 * Set-Cookie via `c.header(...)`. Respects RLS automatically.
 *
 * If SUPABASE_URL is not set, throws so the caller can fall back gracefully.
 */
export function getRequestClient(c: Context): SupabaseClient {
  const url = process.env['SUPABASE_URL'];
  // Node.js sees both VITE_ and non-VITE_ vars when loaded via dotenv — fall back to the
  // VITE_ variant so the user doesn't need to add a second env var for the same value.
  const anonKey =
    process.env['SUPABASE_ANON_KEY'] ?? process.env['VITE_SUPABASE_ANON_KEY'];

  if (!url || !anonKey) {
    throw new Error('Supabase not configured (SUPABASE_URL / SUPABASE_ANON_KEY missing)');
  }

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        const cookieHeader = c.req.header('cookie') ?? '';
        if (!cookieHeader) return [];
        return cookieHeader.split(';').map((part) => {
          const [name, ...rest] = part.trim().split('=');
          return { name: name ?? '', value: rest.join('=') };
        });
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        for (const { name, value, options } of cookiesToSet) {
          const opts = options as Record<string, unknown> | undefined;
          let cookieStr = `${name}=${value}`;
          if (opts?.['path']) cookieStr += `; Path=${String(opts['path'])}`;
          if (opts?.['maxAge'] !== undefined) cookieStr += `; Max-Age=${String(opts['maxAge'])}`;
          if (opts?.['httpOnly']) cookieStr += '; HttpOnly';
          if (opts?.['secure']) cookieStr += '; Secure';
          if (opts?.['sameSite']) cookieStr += `; SameSite=${String(opts['sameSite'])}`;
          c.header('set-cookie', cookieStr);
        }
      },
    },
  });
}
