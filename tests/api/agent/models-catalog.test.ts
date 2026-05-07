import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { listModels, refreshModels, findModel, FALLBACK_MODELS, _resetCache } from '@api/agent/models-catalog';

beforeEach(() => {
  _resetCache();
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
  _resetCache();
});

const MOCK_MODELS_DEV_RESPONSE = {
  togetherai: {
    models: {
      'Qwen/Qwen2.5-72B': {
        id: 'Qwen/Qwen2.5-72B',
        name: 'Qwen 2.5 72B',
        family: 'qwen',
        tool_call: true,
        cost: { input: 1.2, output: 1.2 },
        limit: { context: 32768, output: 4096 },
      },
      'meta-llama/Llama-3.3-70B': {
        id: 'meta-llama/Llama-3.3-70B',
        name: 'Llama 3.3 70B',
        family: 'llama',
        tool_call: true,
        cost: { input: 0.88, output: 0.88 },
        limit: { context: 131072, output: 4096 },
      },
    },
  },
};

describe('listModels', () => {
  it('fetches from models.dev on cold start', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);

    const models = await listModels();
    expect(fetchSpy).toHaveBeenCalledOnce();
    expect(models.length).toBe(2);
    expect(models[0]!.id).toBeTruthy();
  });

  it('returns cached result on second call without force refresh', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);

    await listModels();
    await listModels();

    expect(fetchSpy).toHaveBeenCalledOnce();
  });

  it('force-refresh bypasses the cache', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);

    await listModels();
    await listModels({ forceRefresh: true });

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('returns FALLBACK_MODELS when fetch fails and cache is empty', async () => {
    vi.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('network error'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const models = await listModels();
    expect(models).toEqual(FALLBACK_MODELS);
  });

  it('returns stale cache when fetch fails', async () => {
    // First call succeeds
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);
    await listModels();

    // Second call (force refresh) fails
    vi.spyOn(global, 'fetch').mockRejectedValueOnce(new Error('timeout'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const models = await listModels({ forceRefresh: true });

    // Should return the stale cached result, not fallbacks
    expect(models.length).toBe(2);
    expect(models).not.toEqual(FALLBACK_MODELS);
  });

  it('does not throw when models.dev returns non-ok status', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({ ok: false, status: 503 } as Response);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const models = await listModels();
    expect(models).toEqual(FALLBACK_MODELS);
  });

  it('sorts models by name', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);
    const models = await listModels();
    // Should be sorted alphabetically
    for (let i = 1; i < models.length; i++) {
      expect(models[i - 1]!.name.localeCompare(models[i]!.name)).toBeLessThanOrEqual(0);
    }
  });
});

describe('refreshModels', () => {
  it('delegates to listModels with forceRefresh=true', async () => {
    const fetchSpy = vi.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);

    // Populate cache
    await listModels();
    // refreshModels should bypass cache
    await refreshModels();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});

describe('findModel', () => {
  it('returns null before any listModels call', () => {
    expect(findModel('Qwen/Qwen2.5-72B')).toBeNull();
  });

  it('finds a model by id after listModels populates the cache', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);
    await listModels();

    const model = findModel('Qwen/Qwen2.5-72B');
    expect(model).not.toBeNull();
    expect(model!.id).toBe('Qwen/Qwen2.5-72B');
  });

  it('returns null for unknown model id', async () => {
    vi.spyOn(global, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => MOCK_MODELS_DEV_RESPONSE,
    } as Response);
    await listModels();

    expect(findModel('does-not-exist')).toBeNull();
  });
});
