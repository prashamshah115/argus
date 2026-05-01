import type { BrowserWindow, IpcMain } from 'electron';
import type { DataPlatClient } from '@dataplat/sdk';
import type {
  ChatStreamEvent,
  StartChatRequest,
  StartChatResponse,
} from '../../src/types/agent.js';
import {
  snapshot,
  setApiKey,
  clearApiKey,
  setSelectedModel,
  setSystemPrompt,
} from './settings-store.js';
import { listModels } from './models-catalog.js';
import { runChat } from './chat-orchestrator.js';

const STREAM_CHANNEL = 'argus:agent:event';

interface SetKeyPayload {
  plain: string;
}
interface SetModelPayload {
  id: string;
}
interface SetPromptPayload {
  value: string | null;
}
interface ListModelsPayload {
  forceRefresh?: boolean;
}
interface CancelPayload {
  sessionId: string;
}

export function registerAgentIpc(
  ipcMain: IpcMain,
  getMainWindow: () => BrowserWindow | null,
  dataplatClient: DataPlatClient,
): void {
  // Map of sessionId → AbortController so we can cancel in-flight chats.
  const aborts = new Map<string, AbortController>();

  ipcMain.handle('argus:agent:settings', () => snapshot());

  ipcMain.handle('argus:agent:set-key', (_e, payload: SetKeyPayload) => {
    if (!payload?.plain || typeof payload.plain !== 'string') {
      throw new Error('set-key requires a non-empty `plain` string');
    }
    return setApiKey(payload.plain);
  });

  ipcMain.handle('argus:agent:clear-key', () => clearApiKey());

  ipcMain.handle('argus:agent:set-model', (_e, payload: SetModelPayload) => {
    if (!payload?.id || typeof payload.id !== 'string') {
      throw new Error('set-model requires an `id` string');
    }
    return setSelectedModel(payload.id);
  });

  ipcMain.handle('argus:agent:set-prompt', (_e, payload: SetPromptPayload) => {
    return setSystemPrompt(payload?.value ?? null);
  });

  ipcMain.handle('argus:agent:models', (_e, payload?: ListModelsPayload) => {
    return listModels({ forceRefresh: Boolean(payload?.forceRefresh) });
  });

  ipcMain.handle('argus:agent:refresh-models', () => listModels({ forceRefresh: true }));

  ipcMain.handle('argus:agent:status', () => {
    // We avoid exposing the key — just whether one is set.
    return { hasApiKey: snapshot().hasApiKey };
  });

  ipcMain.handle(
    'argus:agent:start',
    (_e, payload: StartChatRequest): StartChatResponse => {
      if (!payload?.sessionId) {
        throw new Error('start requires a sessionId');
      }
      // Cancel any prior session with the same id (defensive).
      aborts.get(payload.sessionId)?.abort();

      const ctrl = new AbortController();
      aborts.set(payload.sessionId, ctrl);

      const send = (event: ChatStreamEvent) => {
        const win = getMainWindow();
        if (win && !win.isDestroyed()) {
          win.webContents.send(STREAM_CHANNEL, event);
        }
      };

      // Fire-and-forget — the renderer subscribes to the stream channel.
      runChat({
        sessionId: payload.sessionId,
        messages: payload.messages,
        pageContext: payload.pageContext,
        signal: ctrl.signal,
        send,
        client: dataplatClient,
      })
        .catch((err: unknown) => {
          const message = err instanceof Error ? err.message : String(err);
          send({ sessionId: payload.sessionId, type: 'error', message });
        })
        .finally(() => {
          aborts.delete(payload.sessionId);
        });

      return { ok: true, sessionId: payload.sessionId };
    },
  );

  ipcMain.handle('argus:agent:cancel', (_e, payload: CancelPayload) => {
    if (!payload?.sessionId) return { ok: false };
    const ctrl = aborts.get(payload.sessionId);
    if (ctrl) {
      ctrl.abort();
      aborts.delete(payload.sessionId);
    }
    return { ok: true };
  });
}
