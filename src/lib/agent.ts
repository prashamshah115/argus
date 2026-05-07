/**
 * Typed renderer bridge for the AI Agent IPC surface.
 * Wraps window.argus.invoke() / subscribe() for every argus:agent:* channel.
 */
import type {
  AgentSettingsSnapshot,
  ChatStreamEvent,
  ModelEntry,
  StartChatRequest,
  StartChatResponse,
} from '@/types/agent';

async function invoke<T>(channel: string, data?: unknown): Promise<T> {
  return window.argus.invoke(channel, data) as Promise<T>;
}

// ── Settings ───────────────────────────────────────────────────────

export async function getSettings(): Promise<AgentSettingsSnapshot> {
  return invoke('argus:agent:settings');
}

export async function setApiKey(plain: string): Promise<AgentSettingsSnapshot> {
  return invoke('argus:agent:set-key', { plain });
}

export async function clearApiKey(): Promise<AgentSettingsSnapshot> {
  return invoke('argus:agent:clear-key');
}

export async function setModel(id: string): Promise<AgentSettingsSnapshot> {
  return invoke('argus:agent:set-model', { id });
}

export async function setSystemPrompt(value: string | null): Promise<AgentSettingsSnapshot> {
  return invoke('argus:agent:set-prompt', { value });
}

export async function statusReady(): Promise<{ hasApiKey: boolean }> {
  return invoke('argus:agent:status');
}

// ── Models ────────────────────────────────────────────────────────

export async function listModels(opts: { forceRefresh?: boolean } = {}): Promise<ModelEntry[]> {
  return invoke('argus:agent:models', opts);
}

export async function refreshModels(): Promise<ModelEntry[]> {
  return invoke('argus:agent:refresh-models');
}

// ── Chat ──────────────────────────────────────────────────────────

export async function startChat(req: StartChatRequest): Promise<StartChatResponse> {
  return invoke('argus:agent:start', req);
}

export async function cancelChat(sessionId: string): Promise<{ ok: boolean }> {
  return invoke('argus:agent:cancel', { sessionId });
}

/**
 * Subscribe to streamed chat events from the main process.
 * Returns an unsubscribe closure — call it on unmount.
 */
export function subscribeToChatStream(
  listener: (event: ChatStreamEvent) => void,
): () => void {
  return window.argus.subscribe('argus:agent:event', (payload) => {
    listener(payload as ChatStreamEvent);
  });
}
