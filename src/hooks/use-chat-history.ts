import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ChatStreamEvent } from '@/types/agent';

// ---------------------------------------------------------------------------
// Types matching api/routes/chat-history.ts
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
// Fetch helper — /api/chat namespace
// ---------------------------------------------------------------------------

async function chatHistoryFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/chat${path}`, {
    credentials: 'include',
    headers: { 'content-type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${init?.method ?? 'GET'} /api/chat${path} ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// Query keys
// ---------------------------------------------------------------------------

export const chatHistoryKeys = {
  sessions: () => ['chat', 'sessions'] as const,
  session: (id: string) => ['chat', 'session', id] as const,
};

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * Lists all sessions for the authenticated user, latest first.
 * staleTime 60s — the list updates on mutation invalidation.
 */
export function useChatSessions() {
  return useQuery({
    queryKey: chatHistoryKeys.sessions(),
    queryFn: () =>
      chatHistoryFetch<{ sessions: SessionSummary[] }>('/sessions').then((r) => r.sessions),
    staleTime: 60_000,
  });
}

/**
 * Fetches a single session with all its messages.
 * staleTime 0 — always reload on switch so we get latest messages.
 */
export function useChatSession(sessionId: string | null) {
  return useQuery({
    queryKey: chatHistoryKeys.session(sessionId ?? ''),
    queryFn: () =>
      chatHistoryFetch<{ session: SessionSummary; messages: PersistedMessage[] }>(
        `/sessions/${sessionId}`,
      ),
    enabled: !!sessionId,
    staleTime: 0,
  });
}

/**
 * Creates a new empty session and returns its id.
 */
export function useCreateChatSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () =>
      chatHistoryFetch<{ id: string }>('/sessions', { method: 'POST' }).then((r) => r.id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chatHistoryKeys.sessions() });
    },
  });
}

/**
 * Deletes a session (cascades to messages). Invalidates the list.
 */
export function useDeleteChatSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (sessionId: string) =>
      chatHistoryFetch<{ ok: boolean }>(`/sessions/${sessionId}`, { method: 'DELETE' }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: chatHistoryKeys.sessions() });
    },
  });
}

/**
 * Renames a session. Applies an optimistic update on the session list cache.
 */
export function useRenameChatSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sessionId, title }: { sessionId: string; title: string }) =>
      chatHistoryFetch<{ ok: boolean }>(`/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title }),
      }),
    onMutate: async ({ sessionId, title }) => {
      await qc.cancelQueries({ queryKey: chatHistoryKeys.sessions() });
      const prev = qc.getQueryData<SessionSummary[]>(chatHistoryKeys.sessions());
      qc.setQueryData<SessionSummary[]>(chatHistoryKeys.sessions(), (old) =>
        (old ?? []).map((s) => (s.id === sessionId ? { ...s, title } : s)),
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev !== undefined) {
        qc.setQueryData(chatHistoryKeys.sessions(), ctx.prev);
      }
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: chatHistoryKeys.sessions() });
    },
  });
}
