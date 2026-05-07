import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react';
import { toast } from 'sonner';
import {
  cancelChat,
  streamChat,
  type ChatStreamHandle,
} from '@/lib/agent';
import { usePageContext } from '@/hooks/use-page-context';
import type {
  ChatMessage,
  ChatStreamEvent,
  ToolCall,
  Usage,
} from '@/types/agent';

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
  | { type: 'STREAM_EVENT'; event: ChatStreamEvent };

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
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
          // Overwrite the current assistant placeholder's content (used to
          // erase raw <tool_call> JSON that streamed before suppression
          // kicked in).
          const { next, index } = ensureAssistantPlaceholder(state.messages);
          const target = next[index];
          if (!target) return state;
          const updated = next.slice();
          updated[index] = { ...target, content: ev.content };
          return { ...state, messages: updated };
        }
        case 'tool_start': {
          // Promote the in-flight assistant placeholder into a tool-call message.
          const messages = state.messages.slice();
          const last = messages[messages.length - 1];
          const tc: ToolCall = ev.toolCall;
          if (last && last.role === 'assistant') {
            const existingCalls = last.toolCalls ?? [];
            // Avoid duplicates if event re-fires for the same toolCallId.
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
          // Find the assistant message carrying this tool call and push a tool message after it.
          const toolMsg: ChatMessage = {
            id: makeId(),
            role: 'tool',
            toolCallId: ev.toolCallId,
            content: JSON.stringify(ev.error ? { error: ev.error } : ev.result ?? null),
            createdAt: Date.now(),
          };
          // After a tool result, the next assistant turn will start fresh — append a new placeholder.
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
          // Drop trailing empty assistant placeholder if present.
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
          // Show the error inline (replaces empty placeholder) AND toast.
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
}

const Ctx = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
  const pageContext = usePageContext();

  // Keep latest page context + messages reachable from stable callbacks via refs.
  const pageContextRef = useRef(pageContext);
  pageContextRef.current = pageContext;

  const messagesRef = useRef(state.messages);
  messagesRef.current = state.messages;

  // Active stream handle — holds the cancel fn for the in-flight session.
  const streamHandleRef = useRef<ChatStreamHandle | null>(null);

  const send = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const sessionId = makeId();
      const userMessage: ChatMessage = {
        id: makeId(),
        role: 'user',
        content: trimmed,
        createdAt: Date.now(),
      };
      // Build the outbound message list from current messages + the new user turn,
      // stripping non-persistable fields. Filter out any empty assistant placeholders.
      const outbound = [...messagesRef.current, userMessage].filter(
        (m) => !(m.role === 'assistant' && m.content === '' && (m.toolCalls?.length ?? 0) === 0),
      );
      dispatch({ type: 'SEND', userMessage, sessionId });

      // Cancel any in-flight stream before starting a new one.
      streamHandleRef.current?.cancel();
      streamHandleRef.current = null;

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
          // Clean up the handle reference once the session completes.
          if (event.type === 'done' || event.type === 'error') {
            streamHandleRef.current = null;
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
    },
    [],
  );

  const cancel = useCallback(() => {
    const handle = streamHandleRef.current;
    if (!handle) return;
    // Use the handle's cancel (which aborts fetch / unsubscribes IPC).
    handle.cancel();
    streamHandleRef.current = null;
    // Belt-and-braces: also invoke the explicit cancel RPC.
    void cancelChat(handle.sessionId).catch(() => {
      // Cancel is best-effort — the orchestrator will also emit a CANCELED error.
    });
  }, []);

  const clear = useCallback(() => {
    cancel();
    dispatch({ type: 'CLEAR' });
  }, [cancel]);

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
    }),
    [state, send, cancel, clear, togglePanel, openPanel, closePanel],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useChatContext(): ChatContextValue {
  const v = useContext(Ctx);
  if (!v) {
    throw new Error('useChatContext must be used inside <ChatProvider>');
  }
  return v;
}
