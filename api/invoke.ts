import { Hono } from 'hono';
import { DATA_CHANNELS, buildHandlers, type DataChannel } from '../electron/ipc-handlers.js';
import { getClient } from './client.js';

const ALLOWED = new Set<string>(DATA_CHANNELS);

let cachedHandlers: ReturnType<typeof buildHandlers> | null = null;
function getHandlers(): ReturnType<typeof buildHandlers> {
  if (!cachedHandlers) cachedHandlers = buildHandlers(getClient());
  return cachedHandlers;
}

export function createInvokeRoute(): Hono {
  const app = new Hono();

  app.post('/', async (c) => {
    let body: { channel?: unknown; params?: unknown };
    try {
      body = await c.req.json() as { channel?: unknown; params?: unknown };
    } catch {
      return c.json({ error: 'invalid_json' }, 400);
    }
    const { channel, params } = body;
    if (typeof channel !== 'string' || !ALLOWED.has(channel)) {
      return c.json({ error: 'unknown_channel', channel }, 400);
    }
    try {
      const result = await getHandlers()[channel as DataChannel](params);
      return c.json(result ?? null);
    } catch (err) {
      console.error(`[invoke] ${channel}`, err);
      const message = err instanceof Error ? err.message : 'unknown error';
      return c.json({ error: 'handler_error', channel, message }, 500);
    }
  });

  return app;
}
