import dotenv from 'dotenv';
// .env.local wins over .env (Next.js / Vite convention).
// Order matters: dotenv.config does not override already-set vars by default.
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

import { serve } from '@hono/node-server';
import app from './index.js';

serve({ fetch: app.fetch, port: 3000 }, () => {
  console.log('[api] listening on http://localhost:3000');
});
