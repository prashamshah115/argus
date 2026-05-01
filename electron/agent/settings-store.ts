import { app, safeStorage } from 'electron';
import Store from 'electron-store';
import type { AgentSettingsSnapshot } from '../../src/types/agent.js';

interface PersistedSchema {
  togetherApiKeyEncrypted?: number[]; // Buffer serialized as number[] for JSON
  togetherApiKeyPlain?: string; // fallback when safeStorage is unavailable
  selectedModelId?: string;
  systemPromptOverride?: string;
}

let store: Store<PersistedSchema> | null = null;

function getStore(): Store<PersistedSchema> {
  if (!store) {
    store = new Store<PersistedSchema>({
      name: 'agent-settings',
      cwd: app.getPath('userData'),
      // No defaults — absence is meaningful (treated as null/false at the API).
    });
  }
  return store;
}

function encryptionAvailable(): boolean {
  try {
    return safeStorage.isEncryptionAvailable();
  } catch {
    return false;
  }
}

export function snapshot(): AgentSettingsSnapshot {
  const s = getStore();
  return {
    selectedModelId: s.get('selectedModelId') ?? null,
    hasApiKey: Boolean(s.get('togetherApiKeyEncrypted') ?? s.get('togetherApiKeyPlain')),
    systemPromptOverride: s.get('systemPromptOverride') ?? null,
  };
}

export function setSelectedModel(id: string): AgentSettingsSnapshot {
  if (!id || typeof id !== 'string') {
    throw new Error('setSelectedModel: id must be a non-empty string');
  }
  getStore().set('selectedModelId', id);
  return snapshot();
}

export function getSelectedModelId(): string | null {
  return getStore().get('selectedModelId') ?? null;
}

export function setSystemPrompt(value: string | null): AgentSettingsSnapshot {
  const s = getStore();
  if (value === null || value === '') {
    s.delete('systemPromptOverride');
  } else {
    s.set('systemPromptOverride', value);
  }
  return snapshot();
}

export function getSystemPromptOverride(): string | null {
  return getStore().get('systemPromptOverride') ?? null;
}

export function setApiKey(plain: string): AgentSettingsSnapshot {
  if (!plain || typeof plain !== 'string') {
    throw new Error('setApiKey: key must be a non-empty string');
  }
  const s = getStore();
  if (encryptionAvailable()) {
    const buf = safeStorage.encryptString(plain);
    s.set('togetherApiKeyEncrypted', Array.from(buf));
    s.delete('togetherApiKeyPlain');
  } else {
    // Fallback for environments without an OS keychain (rare on Linux).
    // Acceptable for v0; surfaced via console + a warning toast at boot if needed.
    console.warn(
      '[agent/settings] safeStorage is not available — Together API key will be stored in plaintext.',
    );
    s.set('togetherApiKeyPlain', plain);
    s.delete('togetherApiKeyEncrypted');
  }
  return snapshot();
}

export function clearApiKey(): AgentSettingsSnapshot {
  const s = getStore();
  s.delete('togetherApiKeyEncrypted');
  s.delete('togetherApiKeyPlain');
  return snapshot();
}

/**
 * Returns the decrypted plaintext API key, or null if none is set.
 * Main-process only. Never expose this over IPC.
 */
export function getApiKey(): string | null {
  const s = getStore();
  const encrypted = s.get('togetherApiKeyEncrypted');
  if (encrypted && encrypted.length > 0) {
    try {
      const buf = Buffer.from(encrypted);
      return safeStorage.decryptString(buf);
    } catch (err) {
      console.error('[agent/settings] failed to decrypt API key:', err);
      return null;
    }
  }
  const plain = s.get('togetherApiKeyPlain');
  return plain ?? null;
}
