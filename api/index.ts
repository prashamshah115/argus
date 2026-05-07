import { Hono } from 'hono';
import { createInvokeRoute } from './invoke.js';
import { mountAgentRoutes } from './routes/agent.js';
import { mountChatHistoryRoutes } from './routes/chat-history.js';

const app = new Hono();

app.get('/api/health', (c) => c.json({ ok: true, ts: Date.now() }));
app.route('/api/invoke', createInvokeRoute());
mountAgentRoutes(app);
mountChatHistoryRoutes(app);

app.onError((err, c) => {
  console.error('[unhandled]', err);
  const message = err instanceof Error ? err.message : 'unknown error';
  return c.json({ error: 'internal', message }, 500);
});

export default app;
