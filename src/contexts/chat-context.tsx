import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  cancelChat,
  streamChat,
  type ChatStreamHandle,
} from '@/lib/agent';
import { usePageContext } from '@/hooks/use-page-context';
import {
  chatHistoryKeys,
  useChatSession,
  useCreateChatSession,
} from '@/hooks/use-chat-history';
import type {
  ChatMessage,
  ChatStreamEvent,
  ToolCall,
  Usage,
} from '@/types/agent';
import type { PersistedMessage } from '@/hooks/use-chat-history';

const EMPTY_USAGE: Usage = {
  promptTokens: 0,
  completionTokens: 0,
  totalTokens: 0,
  contextTokens: 0,
  estimatedCostUsd: 0,
};

interface ChatState {
  messages: ChatMessage[];
  usage: Usage;
  streaming: boolean;
  currentSessionId: string | null;
  panelOpen: boolean;
}

const INITIAL_STATE: ChatState = {
  messages: [],
  usage: EMPTY_USAGE,
  streaming: false,
  currentSessionId: null,
  panelOpen: false,
};

type Action =
  | { type: 'PANEL_TOGGLE' }
  | { type: 'PANEL_SET'; open: boolean }
  | { type: 'CLEAR' }
  | { type: 'SEND'; userMessage: ChatMessage; sessionId: string }
  | { type: 'STREAM_EVENT'; event: ChatStreamEvent }
  | { type: 'HYDRATE'; messages: ChatMessage[]; sessionId: string };

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Reconstructs ChatMessage[] from a persisted assistant row whose content
 * is { events: ChatStreamEvent[] }. We replay the events into bubble form.
 */
function hydrateFromPersistedMessages(rows: PersistedMessage[]): ChatMessage[] {
  const result: ChatMessage[] = [];

  for (const row of rows) {
    if (row.role === 'user') {
      const content = row.content as { text?: string };
      result.push({
        id: row.id,
        role: 'user',
        content: content.text ?? '',
        createdAt: new Date(row.created_at).getTime(),
      });
      continue;
    }

    if (row.role === 'assistant') {
      const content = row.content as { events?: ChatStreamEvent[] };
      const events: ChatStreamEvent[] = content.events ?? [];
      replayAssistantEvents(events, result);
      continue;
    }

    // tool / system rows — include as-is (edge case)
    result.push({
      id: row.id,
      role: row.role as ChatMessage['role'],
      content: typeof row.content === 'string' ? row.content : JSON.stringify(row.content),
      createdAt: new Date(row.created_at).getTime(),
    });
  }

  return result;
}

/**
 * Replays a stored assistant event array into the message array.
 * Mirrors the reducer's STREAM_EVENT handling for text, tool_start,
 * tool_result events.
 */
function replayAssistantEvents(events: ChatStreamEvent[], into: ChatMessage[]): void {
  let assistantMsg: ChatMessage = {
    id: makeId(),
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
  };
  let assistantPushed = false;

  const ensureAssistant = () => {
    if (!assistantPushed) {
      into.push(assistantMsg);
      assistantPushed = true;
    }
  };

  for (const ev of events) {
    switch (ev.type) {
      case 'text': {
        ensureAssistant();
        const idx = into.indexOf(assistantMsg);
        if (idx !== -1) {
          const target = into[idx];
          if (target) {
            into[idx] = { ...target, content: target.content + ev.delta };
            assistantMsg = into[idx]!;
          }
        }
        break;
      }
      case 'text_replace': {
        ensureAssistant();
        const idx = into.indexOf(assistantMsg);
        if (idx !== -1) {
          const target = into[idx];
          if (target) {
            into[idx] = { ...target, content: ev.content };
            assistantMsg = into[idx]!;
          }
        }
        break;
      }
      case 'tool_start': {
        ensureAssistant();
        const idx = into.indexOf(assistantMsg);
        if (idx !== -1) {
          const existing = into[idx];
          if (existing) {
            const prev = existing.toolCalls ?? [];
            const exists = prev.some((c) => c.id === ev.toolCall.id);
            into[idx] = {
              ...existing,
              toolCalls: exists ? prev : [...prev, ev.toolCall],
            };
            assistantMsg = into[idx]!;
          }
        }
        break;
      }
      case 'tool_result': {
        const toolMsg: ChatMessage = {
          id: makeId(),
          role: 'tool',
          toolCallId: ev.toolCallId,
          content: JSON.stringify(ev.error ? { error: ev.error } : ev.result ?? null),
          createdAt: Date.now(),
        };
        into.push(toolMsg);
        // Reset for next assistant segment
        assistantMsg = {
          id: makeId(),
          role: 'assistant',
          content: '',
          createdAt: Date.now(),
        };
        assistantPushed = false;
        break;
      }
      case 'error': {
        ensureAssistant();
        const idx = into.indexOf(assistantMsg);
        if (idx !== -1) {
          const target = into[idx];
          if (target && target.content === '') {
            into[idx] = { ...target, content: `Error: ${ev.message}` };
            assistantMsg = into[idx]!;
          }
        }
        break;
      }
      // 'usage', 'done', 'text_replace' already handled above or irrelevant at replay
      default:
        break;
    }
  }

  // Drop trailing empty assistant placeholder
  const last = into[into.length - 1];
  if (
    last &&
    last.role === 'assistant' &&
    last.content === '' &&
    (last.toolCalls?.length ?? 0) === 0
  ) {
    into.pop();
  }
}

function ensureAssistantPlaceholder(messages: ChatMessage[]): {
  next: ChatMessage[];
  index: number;
} {
  const last = messages[messages.length - 1];
  if (last && last.role === 'assistant' && (last.toolCalls?.length ?? 0) === 0) {
    return { next: messages, index: messages.length - 1 };
  }
  const placeholder: ChatMessage = {
    id: makeId(),
    role: 'assistant',
    content: '',
    createdAt: Date.now(),
  };
  return { next: [...messages, placeholder], index: messages.length };
}

function reducer(state: ChatState, action: Action): ChatState {
  switch (action.type) {
    case 'PANEL_TOGGLE':
      return { ...state, panelOpen: !state.panelOpen };
    case 'PANEL_SET':
      return { ...state, panelOpen: action.open };
    case 'CLEAR':
      return { ...state, messages: [], usage: EMPTY_USAGE, streaming: false, currentSessionId: null };
    case 'HYDRATE':
      return {
        ...state,
        messages: action.messages,
        usage: EMPTY_USAGE,
        streaming: false,
        currentSessionId: action.sessionId,
      };
    case 'SEND': {
      // Append user message + a fresh assistant placeholder; mark streaming.
      const placeholder: ChatMessage = {
        id: makeId(),
        role: 'assistant',
        content: '',
        createdAt: Date.now(),
      };
      return {
        ...state,
        messages: [...state.messages, action.userMessage, placeholder],
        streaming: true,
        currentSessionId: action.sessionId,
      };
    }
    case 'STREAM_EVENT': {
      const ev = action.event;
      // Only react to events for the active session.
      if (state.currentSessionId !== null && ev.sessionId !== state.currentSessionId) {
        return state;
      }
      switch (ev.type) {
        case 'text': {
          const { next, index } = ensureAssistantPlaceholder(state.messages);
          const target = next[index];
          if (!target) return state;
          const updated = next.slice();
          updated[index] = { ...target, content: target.content + ev.delta };
          return { ...state, messages: updated };
        }
        case 'text_replace': {
          const { next, index } = ensureAssistantPlaceholder(state.messages);
          const target = next[index];
          if (!target) return state;
          const updated = next.slice();
          updated[index] = { ...target, content: ev.content };
          return { ...state, messages: updated };
        }
        case 'tool_start': {
          const messages = state.messages.slice();
          const last = messages[messages.length - 1];
          const tc: ToolCall = ev.toolCall;
          if (last && last.role === 'assistant') {
            const existingCalls = last.toolCalls ?? [];
            const exists = existingCalls.some((c) => c.id === tc.id);
            messages[messages.length - 1] = {
              ...last,
              toolCalls: exists ? existingCalls : [...existingCalls, tc],
            };
          } else {
            messages.push({
              id: makeId(),
              role: 'assistant',
              content: '',
              toolCalls: [tc],
              createdAt: Date.now(),
            });
          }
          return { ...state, messages };
        }
        case 'tool_result': {
          const toolMsg: ChatMessage = {
            id: makeId(),
            role: 'tool',
            toolCallId: ev.toolCallId,
            content: JSON.stringify(ev.error ? { error: ev.error } : ev.result ?? null),
            createdAt: Date.now(),
          };
          const next = [
            ...state.messages,
            toolMsg,
            {
              id: makeId(),
              role: 'assistant' as const,
              content: '',
              createdAt: Date.now(),
            },
          ];
          return { ...state, messages: next };
        }
        case 'usage':
          return { ...state, usage: ev.usage };
        case 'done': {
          const messages = state.messages.slice();
          const last = messages[messages.length - 1];
          if (
            last &&
            last.role === 'assistant' &&
            last.content === '' &&
            (last.toolCalls?.length ?? 0) === 0
          ) {
            messages.pop();
          }
          return { ...state, messages, streaming: false, currentSessionId: null };
        }
        case 'error': {
          const messages = state.messages.slice();
          const last = messages[messages.length - 1];
          const errText = `Error: ${ev.message}`;
          if (last && last.role === 'assistant' && last.content === '') {
            messages[messages.length - 1] = { ...last, content: errText };
          } else {
            messages.push({
              id: makeId(),
              role: 'assistant',
              content: errText,
              createdAt: Date.now(),
            });
          }
          return { ...state, messages, streaming: false, currentSessionId: null };
        }
        default:
          return state;
      }
    }
    default:
      return state;
  }
}

interface ChatContextValue extends ChatState {
  send: (text: string) => void;
  cancel: () => void;
  clear: () => void;
  togglePanel: () => void;
  openPanel: () => void;
  closePanel: () => void;
  switchSession: (sessionId: string) => void;
  newSession: () => void;
}

const Ctx = createContext<ChatContextValue | null>(null);

// ---------------------------------------------------------------------------
// Inner component that handles session hydration (needs access to state)
// ---------------------------------------------------------------------------

interface HydrationWatcherProps {
  dispatch: React.Dispatch<Action>;
  pendingSessionId: React.MutableRefObject<string | null>;
}

function HydrationWatcher({ dispatch, pendingSessionId }: HydrationWatcherProps) {
  const sessionId = pendingSessionId.current;
  const { data } = useChatSession(sessionId);

  useEffect(() => {
    if (!data || !sessionId) return;
    const hydrated = hydrateFromPersistedMessages(data.messages);
    dispatch({ type: 'HYDRATE', messages: hydrated, sessionId });
    pendingSessionId.current = null;
  }, [data, sessionId, dispatch, pendingSessionId]);

  return null;
}

export function ChatProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const pageContext = usePageContext();
  const qc = useQueryClient();
  const createSession = useCreateChatSession();

  // Keep latest page context + messages reachable from stable callbacks via refs.
  const pageContextRef = useRef(pageContext);
  pageContextRef.current = pageContext;

  const messagesRef = useRef(state.messages);
  messagesRef.current = state.messages;

  // Active stream handle — holds the cancel fn for the in-flight session.
  const streamHandleRef = useRef<ChatStreamHandle | null>(null);

  // Session pending hydration — set by switchSession, cleared by HydrationWatcher.
  const pendingSessionIdRef = useRef<string | null>(null);

  // Current server-side session id (used to ensure creation before streaming).
  const serverSessionIdRef = useRef<string | null>(null);

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      // Build the outbound message list from current messages + the new user turn,
      // stripping non-persistable fields. Filter out any empty assistant placeholders.
      const userMessage: ChatMessage = {
        id: makeId(),
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };
      const outbound = [...messagesRef.current, userMessage].filter(
        (m) => !(m.role === 'assistant' && m.content === '' && (m.toolCalls?.length ?? 0) === 0),
      );

      // Cancel any in-flight stream before starting a new one.
      streamHandleRef.current?.cancel();
      streamHandleRef.current = null;

      // If we don't have a server-side session yet, create one first.
      const startStreaming = (sessionId: string) => {
        serverSessionIdRef.current = sessionId;
        dispatch({ type: 'SEND', userMessage, sessionId });

        void streamChat(
          {
            sessionId,
            messages: outbound,
            pageContext: pageContextRef.current,
          },
          (event) => {
            dispatch({ type: 'STREAM_EVENT', event });
            if (event.type === 'error') {
              toast.error(event.message);
            }
            if (event.type === 'done' || event.type === 'error') {
              streamHandleRef.current = null;
              // Refresh session list so title + updated_at appear.
              void qc.invalidateQueries({ queryKey: chatHistoryKeys.sessions() });
            }
          },
        )
          .then((handle) => {
            streamHandleRef.current = handle;
          })
          .catch((err: unknown) => {
            const message = err instanceof Error ? err.message : String(err);
            toast.error(message);
            dispatch({
              type: 'STREAM_EVENT',
              event: { sessionId, type: 'error', message },
            });
          });
      };

      const existingSessionId = serverSessionIdRef.current;
      if (existingSessionId) {
        startStreaming(existingSessionId);
      } else {
        // Create session optimistically before calling Together.
        createSession.mutate(undefined, {
          onSuccess: (id) => {
            startStreaming(id);
          },
          onError: (err: unknown) => {
            const message = err instanceof Error ? err.message : String(err);
            toast.error(`Failed to create session: ${message}`);
          },
        });
      }
    },
    [createSession, qc],
  );

  const cancel = useCallback(() => {
    const handle = streamHandleRef.current;
    if (!handle) return;
    handle.cancel();
    streamHandleRef.current = null;
    void cancelChat(handle.sessionId).catch(() => {});
  }, []);

  const clear = useCallback(() => {
    cancel();
    serverSessionIdRef.current = null;
    dispatch({ type: 'CLEAR' });
  }, [cancel]);

  const newSession = useCallback(() => {
    cancel();
    serverSessionIdRef.current = null;
    pendingSessionIdRef.current = null;
    dispatch({ type: 'CLEAR' });
  }, [cancel]);

  const switchSession = useCallback(
    (sessionId: string) => {
      cancel();
      streamHandleRef.current = null;
      serverSessionIdRef.current = sessionId;
      pendingSessionIdRef.current = sessionId;
      // HYDRATE is dispatched once the data arrives via HydrationWatcher.
      dispatch({ type: 'CLEAR' });
    },
    [cancel],
  );

  const togglePanel = useCallback(() => dispatch({ type: 'PANEL_TOGGLE' }), []);
  const openPanel = useCallback(() => dispatch({ type: 'PANEL_SET', open: true }), []);
  const closePanel = useCallback(() => dispatch({ type: 'PANEL_SET', open: false }), []);

  const value = useMemo<ChatContextValue>(
    () => ({
      ...state,
      send,
      cancel,
      clear,
      togglePanel,
      openPanel,
      closePanel,
      switchSession,
      newSession,
    }),
    [state, send, cancel, clear, togglePanel, openPanel, closePanel, switchSession, newSession],
  );

  return (
    <Ctx.Provider value={value}>
      <HydrationWatcher dispatch={dispatch} pendingSessionId={pendingSessionIdRef} />
      {children}
    </Ctx.Provider>
  );
}

export function useChatContext(): ChatContextValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useChatContext must be used inside <ChatProvider>');
  }
  return v;
}
