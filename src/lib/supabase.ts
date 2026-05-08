import { createBrowserClient } from '@supabase/ssr';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const supabaseConfigError = !url || !anon
  ? 'Supabase env vars missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in the deployment environment.'
  : null;

if (supabaseConfigError) {
  // eslint-disable-next-line no-console
  console.warn(supabaseConfigError);
}

// Use createBrowserClient from @supabase/ssr (NOT createClient from @supabase/supabase-js):
// it stores the session in cookies that the Hono server can read via @supabase/ssr's
// createServerClient. createClient defaults to localStorage, which is invisible to the server.
export const supabase = supabaseConfigError ? null : createBrowserClient(url, anon);
