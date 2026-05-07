import type { AgentSettingsSnapshot } from '../../src/types/agent.js';
import { getServiceClient } from '../supabase.js';
import { encrypt, decrypt } from '../crypto.js';

// ---------------------------------------------------------------------------
// Types matching the Supabase schema (public.user_settings)
// ---------------------------------------------------------------------------

interface UserSettingsRow {
  user_id: string;
  selected_model_id?: string | null;
  system_prompt_override?: string | null;
  together_api_key_encrypted?: Uint8Array | null;
  together_api_key_iv?: Uint8Array | null;
  together_api_key_tag?: Uint8Array | null;
  has_api_key?: boolean | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toBuffer(v: Uint8Array | null | undefined): Buffer {
  if (!v) return Buffer.alloc(0);
  return Buffer.from(v);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Read the current settings for a user and return a safe snapshot.
 * The Together API key is NEVER included in the snapshot — only `hasApiKey`.
 */
export async function snapshot(userId: string): Promise<AgentSettingsSnapshot> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from('user_settings')
    .select('selected_model_id, system_prompt_override, has_api_key')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`settings-store.snapshot: ${error.message}`);
  }

  const row = data as UserSettingsRow | null;
  return {
    selectedModelId: row?.selected_model_id ?? null,
    systemPromptOverride: row?.system_prompt_override ?? null,
    hasApiKey: Boolean(row?.has_api_key),
  };
}

/**
 * Encrypt and persist a Together API key for the user.
 * Returns the updated snapshot (without the key).
 */
export async function setApiKey(userId: string, plain: string): Promise<AgentSettingsSnapshot> {
  if (!plain || typeof plain !== 'string') {
    throw new Error('setApiKey: key must be a non-empty string');
  }
  const { ciphertext, iv, tag } = encrypt(plain);
  const sb = getServiceClient();
  const { error } = await sb.from('user_settings').upsert({
    user_id: userId,
    together_api_key_encrypted: ciphertext,
    together_api_key_iv: iv,
    together_api_key_tag: tag,
  });
  if (error) {
    throw new Error(`settings-store.setApiKey: ${error.message}`);
  }
  return snapshot(userId);
}

/**
 * Remove the stored Together API key for the user.
 * Returns the updated snapshot.
 */
export async function clearApiKey(userId: string): Promise<AgentSettingsSnapshot> {
  const sb = getServiceClient();
  const { error } = await sb.from('user_settings').upsert({
    user_id: userId,
    together_api_key_encrypted: null,
    together_api_key_iv: null,
    together_api_key_tag: null,
  });
  if (error) {
    throw new Error(`settings-store.clearApiKey: ${error.message}`);
  }
  return snapshot(userId);
}

/**
 * Update the selected model ID for the user.
 * Returns the updated snapshot.
 */
export async function setSelectedModel(userId: string, id: string): Promise<AgentSettingsSnapshot> {
  if (!id || typeof id !== 'string') {
    throw new Error('setSelectedModel: id must be a non-empty string');
  }
  const sb = getServiceClient();
  const { error } = await sb.from('user_settings').upsert({
    user_id: userId,
    selected_model_id: id,
  });
  if (error) {
    throw new Error(`settings-store.setSelectedModel: ${error.message}`);
  }
  return snapshot(userId);
}

/**
 * Get the currently selected model ID (or null if not set).
 */
export async function getSelectedModelId(userId: string): Promise<string | null> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from('user_settings')
    .select('selected_model_id')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    throw new Error(`settings-store.getSelectedModelId: ${error.message}`);
  }
  const row = data as UserSettingsRow | null;
  return row?.selected_model_id ?? null;
}

/**
 * Update the system prompt override for the user.
 * Pass null or empty string to clear.
 * Returns the updated snapshot.
 */
export async function setSystemPrompt(userId: string, value: string | null): Promise<AgentSettingsSnapshot> {
  const sb = getServiceClient();
  const { error } = await sb.from('user_settings').upsert({
    user_id: userId,
    system_prompt_override: value === '' ? null : value,
  });
  if (error) {
    throw new Error(`settings-store.setSystemPrompt: ${error.message}`);
  }
  return snapshot(userId);
}

/**
 * Get the system prompt override (or null if not set).
 */
export async function getSystemPromptOverride(userId: string): Promise<string | null> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from('user_settings')
    .select('system_prompt_override')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) {
    throw new Error(`settings-store.getSystemPromptOverride: ${error.message}`);
  }
  const row = data as UserSettingsRow | null;
  return row?.system_prompt_override ?? null;
}

/**
 * Decrypt and return the Together API key for the user.
 *
 * SERVER-ONLY: Never return this value from any HTTP route.
 * Used by the chat orchestrator to authenticate with Together AI.
 *
 * Returns null if no key has been set.
 */
export async function getApiKey(userId: string): Promise<string | null> {
  const sb = getServiceClient();
  const { data, error } = await sb
    .from('user_settings')
    .select('together_api_key_encrypted, together_api_key_iv, together_api_key_tag')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw new Error(`settings-store.getApiKey: ${error.message}`);
  }

  const row = data as UserSettingsRow | null;
  if (!row?.together_api_key_encrypted) return null;

  const ciphertext = toBuffer(row.together_api_key_encrypted);
  const iv = toBuffer(row.together_api_key_iv);
  const tag = toBuffer(row.together_api_key_tag);

  if (ciphertext.length === 0 || iv.length === 0 || tag.length === 0) return null;

  return decrypt(ciphertext, iv, tag);
}
