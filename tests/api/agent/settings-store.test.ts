import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { randomBytes } from 'node:crypto';

// We need APP_ENCRYPTION_KEY for crypto.ts
const VALID_KEY = randomBytes(32).toString('base64');

// Mock supabase.ts — we never want real Supabase calls in tests
vi.mock('@api/supabase', () => ({
  getServiceClient: vi.fn(),
  getRequestClient: vi.fn(),
}));

// Mock crypto.ts — use real implementation but with env var preset
// (crypto.ts reads from process.env at call time, so just set it)
beforeEach(() => {
  process.env['APP_ENCRYPTION_KEY'] = VALID_KEY;
  vi.resetModules();
});

afterEach(() => {
  delete process.env['APP_ENCRYPTION_KEY'];
});

function makeMockSupabase(overrides: Record<string, unknown> = {}) {
  return {
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      upsert: vi.fn().mockResolvedValue({ error: null }),
      ...overrides,
    }),
  };
}

describe('settings-store (Supabase-backed)', () => {
  describe('snapshot', () => {
    it('returns empty snapshot when user has no settings row', async () => {
      const { getServiceClient } = await import('@api/supabase');
      vi.mocked(getServiceClient).mockReturnValue(makeMockSupabase() as never);

      const { snapshot } = await import('@api/agent/settings-store');
      const result = await snapshot('user-123');

      expect(result).toEqual({
        selectedModelId: null,
        systemPromptOverride: null,
        hasApiKey: false,
      });
    });

    it('returns snapshot with values from DB row', async () => {
      const { getServiceClient } = await import('@api/supabase');
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            selected_model_id: 'Qwen/Qwen2.5-72B-Instruct-Turbo',
            system_prompt_override: 'Be concise.',
            has_api_key: true,
          },
          error: null,
        }),
        upsert: vi.fn().mockResolvedValue({ error: null }),
      };
      vi.mocked(getServiceClient).mockReturnValue({ from: vi.fn().mockReturnValue(mockChain) } as never);

      const { snapshot } = await import('@api/agent/settings-store');
      const result = await snapshot('user-123');

      expect(result.selectedModelId).toBe('Qwen/Qwen2.5-72B-Instruct-Turbo');
      expect(result.systemPromptOverride).toBe('Be concise.');
      expect(result.hasApiKey).toBe(true);
    });

    it('throws on Supabase error', async () => {
      const { getServiceClient } = await import('@api/supabase');
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: { message: 'DB error' } }),
        upsert: vi.fn(),
      };
      vi.mocked(getServiceClient).mockReturnValue({ from: vi.fn().mockReturnValue(mockChain) } as never);

      const { snapshot } = await import('@api/agent/settings-store');
      await expect(snapshot('user-123')).rejects.toThrow('DB error');
    });
  });

  describe('setApiKey', () => {
    it('encrypts and upserts the key as base64 strings, then returns updated snapshot', async () => {
      const { getServiceClient } = await import('@api/supabase');
      const upsertMock = vi.fn().mockResolvedValue({ error: null });
      const selectForSnapshot = vi.fn().mockReturnThis();
      const eqForSnapshot = vi.fn().mockReturnThis();
      const maybeSingleForSnapshot = vi.fn().mockResolvedValue({
        data: { selected_model_id: null, system_prompt_override: null, has_api_key: true },
        error: null,
      });

      // setApiKey calls upsert first, then calls snapshot() which does a select
      let callCount = 0;
      vi.mocked(getServiceClient).mockReturnValue({
        from: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount === 1) {
            // First call: the upsert
            return { upsert: upsertMock };
          }
          // Second call: snapshot's select
          return {
            select: selectForSnapshot,
            eq: eqForSnapshot,
            maybeSingle: maybeSingleForSnapshot,
          };
        }),
      } as never);

      const { setApiKey } = await import('@api/agent/settings-store');
      const result = await setApiKey('user-123', 'sk-together-api-key');

      // Verify upsert was called with base64-encoded string fields (not Buffers)
      const upsertArgs = upsertMock.mock.calls[0]?.[0] as Record<string, unknown>;
      expect(upsertArgs['user_id']).toBe('user-123');

      // Fields must be base64 strings, not Buffers
      const enc = upsertArgs['together_api_key_encrypted'];
      const iv = upsertArgs['together_api_key_iv'];
      const tag = upsertArgs['together_api_key_tag'];

      expect(typeof enc).toBe('string');
      expect(typeof iv).toBe('string');
      expect(typeof tag).toBe('string');

      // Confirm they are valid base64 (round-trip to Buffer succeeds)
      expect(() => Buffer.from(enc as string, 'base64')).not.toThrow();
      expect(() => Buffer.from(iv as string, 'base64')).not.toThrow();
      expect(() => Buffer.from(tag as string, 'base64')).not.toThrow();

      // key itself should NOT be in the upsert payload
      expect(upsertArgs).not.toHaveProperty('together_api_key_plain');

      // snapshot returned
      expect(result.hasApiKey).toBe(true);
    });

    it('throws if plain is empty', async () => {
      const { getServiceClient } = await import('@api/supabase');
      vi.mocked(getServiceClient).mockReturnValue(makeMockSupabase() as never);

      const { setApiKey } = await import('@api/agent/settings-store');
      await expect(setApiKey('user-123', '')).rejects.toThrow('non-empty string');
    });
  });

  describe('clearApiKey', () => {
    it('upserts null for all encrypted columns', async () => {
      const { getServiceClient } = await import('@api/supabase');
      const upsertMock = vi.fn().mockResolvedValue({ error: null });
      let callCount = 0;
      vi.mocked(getServiceClient).mockReturnValue({
        from: vi.fn().mockImplementation(() => {
          callCount++;
          if (callCount === 1) return { upsert: upsertMock };
          return {
            select: vi.fn().mockReturnThis(),
            eq: vi.fn().mockReturnThis(),
            maybeSingle: vi.fn().mockResolvedValue({
              data: { selected_model_id: null, system_prompt_override: null, has_api_key: false },
              error: null,
            }),
          };
        }),
      } as never);

      const { clearApiKey } = await import('@api/agent/settings-store');
      const result = await clearApiKey('user-123');

      const upsertArgs = upsertMock.mock.calls[0]?.[0] as Record<string, unknown>;
      expect(upsertArgs['together_api_key_encrypted']).toBeNull();
      expect(upsertArgs['together_api_key_iv']).toBeNull();
      expect(upsertArgs['together_api_key_tag']).toBeNull();
      expect(result.hasApiKey).toBe(false);
    });
  });

  describe('getApiKey', () => {
    it('returns null when no key is stored', async () => {
      const { getServiceClient } = await import('@api/supabase');
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null }),
      };
      vi.mocked(getServiceClient).mockReturnValue({ from: vi.fn().mockReturnValue(mockChain) } as never);

      const { getApiKey } = await import('@api/agent/settings-store');
      const result = await getApiKey('user-123');
      expect(result).toBeNull();
    });

    it('decrypts and returns the key when stored as base64 strings', async () => {
      // Use real crypto to encrypt, then store as base64 strings (as settings-store now does),
      // then decrypt via getApiKey.
      const { encrypt } = await import('@api/crypto');
      const plainKey = 'sk-together-real-api-key';
      const blob = encrypt(plainKey);

      // Convert to base64 strings — this mirrors what setApiKey now stores
      const encB64 = blob.ciphertext.toString('base64');
      const ivB64 = blob.iv.toString('base64');
      const tagB64 = blob.tag.toString('base64');

      const { getServiceClient } = await import('@api/supabase');
      const mockChain = {
        select: vi.fn().mockReturnThis(),
        eq: vi.fn().mockReturnThis(),
        maybeSingle: vi.fn().mockResolvedValue({
          data: {
            together_api_key_encrypted: encB64,
            together_api_key_iv: ivB64,
            together_api_key_tag: tagB64,
          },
          error: null,
        }),
      };
      vi.mocked(getServiceClient).mockReturnValue({ from: vi.fn().mockReturnValue(mockChain) } as never);

      const { getApiKey } = await import('@api/agent/settings-store');
      const result = await getApiKey('user-123');
      expect(result).toBe(plainKey);
    });
  });
});
