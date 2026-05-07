import { createBrowserClient } from '@supabase/ssr';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

if (!url || !anon) {
  // eslint-disable-next-line no-console
  console.warn('Supabase env vars missing — auth will not work');
}

// Use createBrowserClient from @supabase/ssr (NOT createClient from @supabase/supabase-js):
// it stores the session in cookies that the Hono server can read via @supabase/ssr's
// createServerClient. createClient defaults to localStorage, which is invisible to the server.
export const supabase = createBrowserClient(url ?? '', anon ?? '');
