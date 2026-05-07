import { Hono } from 'hono';
import type { Context } from 'hono';
import { randomUUID } from 'node:crypto';
import { requireAuth } from '../auth.js';
import { getRequestClient, getServiceClient } from '../supabase.js';
import type { ChatStreamEvent } from '../../src/types/agent.js';

// ---------------------------------------------------------------------------
// Shared types (also exported for frontend use via the fetch layer)
// ---------------------------------------------------------------------------

export interface SessionSummary {
  id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface PersistedMessage {
  id: string;
  role: 'user' | 'assistant' | 'tool' | 'system';
  content: { text: string } | { events: ChatStreamEvent[] } | unknown;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Helper: extract userId from context (set by requireAuth)
// ---------------------------------------------------------------------------

function getUserId(c: Context): string {
  return c.get('userId') as string;
}

// ---------------------------------------------------------------------------
// Route definitions
// ---------------------------------------------------------------------------

const chatHistory = new Hono();

// All chat-history routes require authentication
chatHistory.use('*', requireAuth);

/**
 * GET /api/chat/sessions
 * Returns all sessions for the authenticated user, latest first.
 */
chatHistory.get('/sessions', async (c) => {
  const userId = getUserId(c);
  const supabase = getRequestClient(c);

  try {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('id, title, created_at, updated_at')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('[chat-history] list sessions error', error);
      return c.json({ error: 'Failed to list sessions' }, 500);
    }

    const sessions: SessionSummary[] = (data ?? []).map((row) => ({
      id: row.id as string,
      title: row.title as string | null,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
    }));

    return c.json({ sessions });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[chat-history] list sessions thrown', message);
    return c.json({ error: 'Internal error' }, 500);
  }
});

/**
 * POST /api/chat/sessions
 * Creates a new empty session and returns its id.
 */
chatHistory.post('/sessions', async (c) => {
  const userId = getUserId(c);
  const supabase = getRequestClient(c);

  const id = randomUUID();

  try {
    const { error } = await supabase
      .from('chat_sessions')
      .insert({ id, user_id: userId });

    if (error) {
      console.error('[chat-history] create session error', error);
      return c.json({ error: 'Failed to create session' }, 500);
    }

    return c.json({ id });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[chat-history] create session thrown', message);
    return c.json({ error: 'Internal error' }, 500);
  }
});

/**
 * GET /api/chat/sessions/:id
 * Returns a session and its messages in chronological order.
 */
chatHistory.get('/sessions/:id', async (c) => {
  const userId = getUserId(c);
  const sessionId = c.req.param('id');
  const supabase = getRequestClient(c);

  try {
    // Fetch session (RLS ensures only the owner can read it)
    const { data: sessionRow, error: sessionErr } = await supabase
      .from('chat_sessions')
      .select('id, title, created_at, updated_at')
      .eq('id', sessionId)
      .eq('user_id', userId)
      .maybeSingle();

    if (sessionErr) {
      console.error('[chat-history] get session error', sessionErr);
      return c.json({ error: 'Failed to fetch session' }, 500);
    }

    if (!sessionRow) {
      return c.json({ error: 'not found' }, 404);
    }

    // Fetch messages
    const { data: messageRows, error: msgErr } = await supabase
      .from('chat_messages')
      .select('id, role, content, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (msgErr) {
      console.error('[chat-history] get messages error', msgErr);
      return c.json({ error: 'Failed to fetch messages' }, 500);
    }

    const session = {
      id: sessionRow.id as string,
      title: sessionRow.title as string | null,
      created_at: sessionRow.created_at as string,
      updated_at: sessionRow.updated_at as string,
    };

    const messages: PersistedMessage[] = (messageRows ?? []).map((row) => ({
      id: row.id as string,
      role: row.role as PersistedMessage['role'],
      content: row.content as PersistedMessage['content'],
      created_at: row.created_at as string,
    }));

    return c.json({ session, messages });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[chat-history] get session thrown', message);
    return c.json({ error: 'Internal error' }, 500);
  }
});

/**
 * PATCH /api/chat/sessions/:id
 * Renames a session. Body: { title: string }
 */
chatHistory.patch('/sessions/:id', async (c) => {
  const userId = getUserId(c);
  const sessionId = c.req.param('id');

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: 'Invalid JSON body' }, 400);
  }

  if (
    !body ||
    typeof body !== 'object' ||
    typeof (body as Record<string, unknown>)['title'] !== 'string'
  ) {
    return c.json({ error: 'title must be a string' }, 400);
  }

  const title = (body as Record<string, string>)['title'];
  const supabase = getRequestClient(c);

  try {
    // Use service client for the update to guarantee updated_at trigger fires
    const svc = getServiceClient();
    const { error } = await svc
      .from('chat_sessions')
      .update({ title })
      .eq('id', sessionId)
      .eq('user_id', userId);

    if (error) {
      console.error('[chat-history] rename session error', error);
      return c.json({ error: 'Failed to rename session' }, 500);
    }

    return c.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[chat-history] rename session thrown', message);
    return c.json({ error: 'Internal error' }, 500);
  }
});

/**
 * DELETE /api/chat/sessions/:id
 * Deletes a session and its messages (cascade).
 */
chatHistory.delete('/sessions/:id', async (c) => {
  const userId = getUserId(c);
  const sessionId = c.req.param('id');
  const supabase = getRequestClient(c);

  try {
    const { error } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('user_id', userId);

    if (error) {
      console.error('[chat-history] delete session error', error);
      return c.json({ error: 'Failed to delete session' }, 500);
    }

    return c.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error('[chat-history] delete session thrown', message);
    return c.json({ error: 'Internal error' }, 500);
  }
});

// ---------------------------------------------------------------------------
// Mount helper
// ---------------------------------------------------------------------------

export function mountChatHistoryRoutes(app: Hono): void {
  app.route('/api/chat', chatHistory);
}
