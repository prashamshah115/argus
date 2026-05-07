/**
 * Typed renderer bridge for the AI Agent IPC/HTTP surface.
 *
 * In Electron mode (VITE_TARGET === 'electron'):
 *   - All calls go through window.argus.invoke() / subscribe()
 *
 * In web mode (default):
 *   - Non-streaming calls go through agentInvokeWeb() → POST /api/agent/<action>
 *   - Chat streaming uses startChatWeb() → streaming fetch POST /api/agent/start
 *
 * The unified streamChat() entry point works in both modes and is the
 * recommended API for the chat hook. Legacy startChat() + subscribeToChatStream()
 * are preserved for Electron callers but throw in web mode.
 */
import type {
  AgentSettingsSnapshot,
  ChatStreamEvent,
  ModelEntry,
  StartChatRequest,
  StartChatResponse,
} from '@/types/agent';

const TARGET = (import.meta.env.VITE_TARGET as 'electron' | 'web' | undefined) ?? 'web';

// ── Internal: web transport ───────────────────────────────────────────────────

async function agentInvokeWeb<T>(action: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api/agent/${action}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(body ?? {}),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`POST /api/agent/${action} ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ── Settings ──────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<AgentSettingsSnapshot> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:settings') as Promise<AgentSettingsSnapshot>;
  }
  return agentInvokeWeb<AgentSettingsSnapshot>('settings');
}

export async function setApiKey(plain: string): Promise<AgentSettingsSnapshot> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:set-key', { plain }) as Promise<AgentSettingsSnapshot>;
  }
  return agentInvokeWeb<AgentSettingsSnapshot>('set-key', { plain });
}

export async function clearApiKey(): Promise<AgentSettingsSnapshot> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:clear-key') as Promise<AgentSettingsSnapshot>;
  }
  return agentInvokeWeb<AgentSettingsSnapshot>('clear-key');
}

export async function setModel(id: string): Promise<AgentSettingsSnapshot> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:set-model', { id }) as Promise<AgentSettingsSnapshot>;
  }
  return agentInvokeWeb<AgentSettingsSnapshot>('set-model', { id });
}

export async function setSystemPrompt(value: string | null): Promise<AgentSettingsSnapshot> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:set-prompt', { value }) as Promise<AgentSettingsSnapshot>;
  }
  return agentInvokeWeb<AgentSettingsSnapshot>('set-prompt', { value });
}

export async function statusReady(): Promise<{ hasApiKey: boolean }> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:status') as Promise<{ hasApiKey: boolean }>;
  }
  return agentInvokeWeb<{ hasApiKey: boolean }>('status');
}

// ── Models ────────────────────────────────────────────────────────────────────

export async function listModels(opts: { forceRefresh?: boolean } = {}): Promise<ModelEntry[]> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:models', opts) as Promise<ModelEntry[]>;
  }
  return agentInvokeWeb<ModelEntry[]>('models', opts);
}

export async function refreshModels(): Promise<ModelEntry[]> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:refresh-models') as Promise<ModelEntry[]>;
  }
  return agentInvokeWeb<ModelEntry[]>('refresh-models');
}

// ── Chat: cancel ─────────────────────────────────────────────────────────────

export async function cancelChat(sessionId: string): Promise<{ ok: boolean }> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:cancel', { sessionId }) as Promise<{ ok: boolean }>;
  }
  return agentInvokeWeb<{ ok: boolean }>('cancel', { sessionId });
}

// ── Chat: unified streaming entry point ───────────────────────────────────────

/**
 * Handle returned from streamChat(). Call cancel() to abort the in-flight
 * request and clean up subscriptions.
 */
export interface ChatStreamHandle {
  sessionId: string;
  cancel: () => void;
}

/**
 * Start a chat session and stream events to listener.
 * Works in both Electron and web modes.
 *
 * In Electron mode: delegates to startChat() + subscribeToChatStream(),
 *   filtered by sessionId.
 * In web mode: uses a streaming fetch POST to /api/agent/start and
 *   reads SSE frames via ReadableStream.
 *
 * The returned handle exposes:
 *   - sessionId: the active session id (may differ from req.sessionId if
 *     the server generated one)
 *   - cancel(): abort the stream and notify the server
 */
export async function streamChat(
  req: StartChatRequest,
  listener: (event: ChatStreamEvent) => void,
): Promise<ChatStreamHandle> {
  if (TARGET === 'electron') {
    return startChatElectron(req, listener);
  }
  return startChatWeb(req, listener);
}

// ── Internal: Electron path ───────────────────────────────────────────────────

async function startChatElectron(
  req: StartChatRequest,
  listener: (event: ChatStreamEvent) => void,
): Promise<ChatStreamHandle> {
  const unsubscribe = window.argus.subscribe('argus:agent:event', (payload) => {
    const ev = payload as ChatStreamEvent;
    if (ev.sessionId === req.sessionId) {
      listener(ev);
      if (ev.type === 'done' || ev.type === 'error') {
        unsubscribe();
      }
    }
  });

  const res = await (window.argus.invoke('argus:agent:start', req) as Promise<StartChatResponse>);

  return {
    sessionId: res.sessionId,
    cancel: () => {
      unsubscribe();
      window.argus
        .invoke('argus:agent:cancel', { sessionId: res.sessionId })
        .catch(() => {});
    },
  };
}

// ── Internal: web path ────────────────────────────────────────────────────────

async function startChatWeb(
  req: StartChatRequest,
  listener: (event: ChatStreamEvent) => void,
): Promise<ChatStreamHandle> {
  const ctrl = new AbortController();

  const res = await fetch('/api/agent/start', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(req),
    signal: ctrl.signal,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`POST /api/agent/start ${res.status}: ${text}`);
  }

  // Prefer the header-provided sessionId (server may assign one).
  const sessionId = res.headers.get('X-Session-Id') ?? req.sessionId;

  if (!res.body) {
    throw new Error('streaming response body missing');
  }

  // Consume the SSE stream in the background.
  void (async () => {
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        // Split on blank-line SSE frame separator.
        let idx: number;
        while ((idx = buffer.indexOf('\n\n')) !== -1) {
          const frame = buffer.slice(0, idx);
          buffer = buffer.slice(idx + 2);
          const dataLines = frame.split('\n').filter((l) => l.startsWith('data: '));
          if (!dataLines.length) continue;
          const json = dataLines.map((l) => l.slice('data: '.length)).join('\n');
          try {
            const ev = JSON.parse(json) as ChatStreamEvent;
            listener(ev);
          } catch (parseErr) {
            console.warn('[agent] failed to parse SSE frame', parseErr, json);
          }
        }
      }
    } catch (err: unknown) {
      if (ctrl.signal.aborted) return; // expected on cancel
      const message = err instanceof Error ? err.message : String(err);
      listener({ sessionId, type: 'error', message });
    }
  })();

  return {
    sessionId,
    cancel: () => {
      ctrl.abort();
      // Belt-and-braces: tell the server too (best-effort).
      fetch('/api/agent/cancel', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId }),
      }).catch(() => {});
    },
  };
}

// ── Legacy API (Electron-only) ────────────────────────────────────────────────
//
// Kept for any existing Electron callers that haven't migrated to streamChat().
// In web mode these throw with a clear migration message.

/**
 * @deprecated Use streamChat() instead.
 * In web mode this always throws — the streaming POST does not separate
 * start from subscription. Electron callers may continue to use this.
 */
export async function startChat(req: StartChatRequest): Promise<StartChatResponse> {
  if (TARGET === 'electron') {
    return window.argus.invoke('argus:agent:start', req) as Promise<StartChatResponse>;
  }
  throw new Error(
    'startChat() is electron-only. Use streamChat(req, listener) in web mode.',
  );
}

/**
 * @deprecated Use streamChat() instead.
 * In web mode this always throws — subscribe is not separate from the
 * streaming POST. Electron callers may continue to use this.
 */
export function subscribeToChatStream(
  listener: (event: ChatStreamEvent) => void,
): () => void {
  if (TARGET === 'electron') {
    return window.argus.subscribe('argus:agent:event', (payload) => {
      listener(payload as ChatStreamEvent);
    });
  }
  throw new Error(
    'subscribeToChatStream() is electron-only. Use streamChat(req, listener) in web mode.',
  );
}
