import { Hono } from 'hono';
import type { Context } from 'hono';
import { randomUUID } from 'node:crypto';
import { requireAuth } from '../auth.js';
import { getClient } from '../client.js';
import { createSSEStream } from '../sse.js';
import {
  snapshot,
  setApiKey,
  clearApiKey,
  setSelectedModel,
  setSystemPrompt,
} from '../agent/settings-store.js';
import { listModels, refreshModels } from '../agent/models-catalog.js';
import { runChat } from '../agent/chat-orchestrator.js';
import type { StartChatRequest } from '../../src/types/agent.js';

// ---------------------------------------------------------------------------
// Per-session abort controller map
// Limitation: this is in-memory and only works within a single warm function
// instance. If Vercel spawns two instances, cancel won't reach the other.
// TODO(phase-5): upgrade to a shared KV-backed approach if multi-instance
// cancellation is needed.
// ---------------------------------------------------------------------------
const activeAborts = new Map<string, AbortController>();

// ---------------------------------------------------------------------------
// Helper: extract userId from context (set by requireAuth)
// ---------------------------------------------------------------------------
function getUserId(c: Context): string {
  return c.get('userId') as string;
}

// ---------------------------------------------------------------------------
// Route definitions
// ---------------------------------------------------------------------------

const agent = new Hono();

// All agent routes require authentication
agent.use('*', requireAuth);

/**
 * POST /api/agent/settings
 * Returns the current settings snapshot for the authenticated user.
 */
agent.post('/settings', async (c) => {
  const userId = getUserId(c);
  const snap = await snapshot(userId);
  return c.json(snap);
});

/**
 * POST /api/agent/set-key
 * Body: { plain: string }
 * Encrypts and stores the Together API key. Returns updated snapshot.
 */
agent.post('/set-key', async (c) => {
  const userId = getUserId(c);
  const body = await c.req.json() as { plain?: string };
  if (!body.plain || typeof body.plain !== 'string') {
    return c.json({ error: 'plain is required and must be a non-empty string' }, 400);
  }
  const snap = await setApiKey(userId, body.plain);
  return c.json(snap);
});

/**
 * POST /api/agent/clear-key
 * Removes the stored Together API key. Returns updated snapshot.
 */
agent.post('/clear-key', async (c) => {
  const userId = getUserId(c);
  const snap = await clearApiKey(userId);
  return c.json(snap);
});

/**
 * POST /api/agent/set-model
 * Body: { id: string }
 * Updates the selected model. Returns updated snapshot.
 */
agent.post('/set-model', async (c) => {
  const userId = getUserId(c);
  const body = await c.req.json() as { id?: string };
  if (!body.id || typeof body.id !== 'string') {
    return c.json({ error: 'id is required and must be a non-empty string' }, 400);
  }
  const snap = await setSelectedModel(userId, body.id);
  return c.json(snap);
});

/**
 * POST /api/agent/set-prompt
 * Body: { value: string | null }
 * Updates the system prompt override. Returns updated snapshot.
 */
agent.post('/set-prompt', async (c) => {
  const userId = getUserId(c);
  const body = await c.req.json() as { value?: string | null };
  const value = body.value ?? null;
  const snap = await setSystemPrompt(userId, value);
  return c.json(snap);
});

/**
 * POST /api/agent/status
 * Returns { hasApiKey: boolean } — safe to display in UI.
 */
agent.post('/status', async (c) => {
  const userId = getUserId(c);
  const snap = await snapshot(userId);
  return c.json({ hasApiKey: snap.hasApiKey });
});

/**
 * POST /api/agent/models
 * Body: { forceRefresh?: boolean }
 * Returns the cached (or freshly fetched) model list.
 */
agent.post('/models', async (c) => {
  const body = await c.req.json().catch(() => ({}) as object) as { forceRefresh?: boolean };
  const models = await listModels({ forceRefresh: Boolean(body.forceRefresh) });
  return c.json(models);
});

/**
 * POST /api/agent/refresh-models
 * Force-refreshes the model catalog and returns the new list.
 */
agent.post('/refresh-models', async (c) => {
  const models = await refreshModels();
  return c.json(models);
});

/**
 * POST /api/agent/start
 * Body: StartChatRequest (sessionId, messages, pageContext)
 *
 * Returns Content-Type: text/event-stream.
 * Each SSE frame is: data: <ChatStreamEvent JSON>\n\n
 *
 * Phase 4B handoff note:
 *   The renderer should:
 *   - fetch('/api/agent/start', { method: 'POST', body: JSON.stringify(req), credentials: 'include' })
 *   - read response.body via getReader() + TextDecoder
 *   - split on '\n\n', strip 'data: ', JSON.parse each frame as ChatStreamEvent
 */
agent.post('/start', async (c) => {
  const userId = getUserId(c);
  const body = await c.req.json() as Partial<StartChatRequest>;

  const sessionId = body.sessionId ?? randomUUID();
  const messages = body.messages ?? [];
  const pageContext = body.pageContext ?? { route: '/', pathname: '/', params: {} };

  // Cancel any prior session with the same id (defensive).
  activeAborts.get(sessionId)?.abort();

  const ctrl = new AbortController();
  activeAborts.set(sessionId, ctrl);

  const { stream, send, close } = createSSEStream();

  // Start the orchestrator asynchronously — it will push events into the stream.
  runChat({
    userId,
    sessionId,
    messages,
    pageContext,
    signal: ctrl.signal,
    send,
    client: getClient(),
  })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      send({ sessionId, type: 'error', message });
    })
    .finally(() => {
      activeAborts.delete(sessionId);
      close();
    });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'X-Session-Id': sessionId,
    },
  });
});

/**
 * POST /api/agent/cancel
 * Body: { sessionId: string }
 * Aborts an in-flight chat session identified by sessionId.
 *
 * Note: only works if the start and cancel requests hit the same warm
 * function instance (in-memory Map). This is acceptable for Phase 4.
 * Phase 5+ may upgrade to a shared KV approach for multi-instance support.
 */
agent.post('/cancel', async (c) => {
  const body = await c.req.json() as { sessionId?: string };
  if (!body.sessionId) {
    return c.json({ ok: false, error: 'sessionId is required' }, 400);
  }
  const ctrl = activeAborts.get(body.sessionId);
  if (ctrl) {
    ctrl.abort();
    activeAborts.delete(body.sessionId);
    return c.json({ ok: true });
  }
  return c.json({ ok: false, reason: 'session not found (may have already completed)' });
});

// ---------------------------------------------------------------------------
// Mount helper
// ---------------------------------------------------------------------------

export function mountAgentRoutes(app: Hono): void {
  app.route('/api/agent', agent);
}
