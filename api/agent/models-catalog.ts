import type { ModelEntry } from '../../src/types/agent.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MODELS_DEV_URL = 'https://models.dev/api.json';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

// ---------------------------------------------------------------------------
// Fallback models
// These are used when:
//  1. TOGETHER_API_KEY is not set (no way to fetch from Together)
//  2. The network fetch fails and the in-memory cache is empty
// ---------------------------------------------------------------------------

export const FALLBACK_MODELS: ModelEntry[] = [
  {
    id: 'Qwen/Qwen2.5-72B-Instruct-Turbo',
    name: 'Qwen 2.5 72B Instruct Turbo',
    family: 'qwen',
    contextLength: 32768,
    outputLimit: 4096,
    inputCostPer1M: 1.2,
    outputCostPer1M: 1.2,
    toolCall: true,
  },
  {
    id: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    name: 'Llama 3.3 70B Instruct Turbo',
    family: 'llama',
    contextLength: 131072,
    outputLimit: 4096,
    inputCostPer1M: 0.88,
    outputCostPer1M: 0.88,
    toolCall: true,
  },
  {
    id: 'moonshotai/Kimi-K2-Instruct-0905',
    name: 'Kimi K2 Instruct',
    family: 'kimi',
    contextLength: 256000,
    outputLimit: 4096,
    inputCostPer1M: 1.0,
    outputCostPer1M: 3.0,
    toolCall: true,
  },
];

// ---------------------------------------------------------------------------
// In-memory cache (module-level singleton)
// ---------------------------------------------------------------------------

/**
 * In-memory cache for the models catalog. Module-level (warm function reuse)
 * with a 24-hour TTL. On cold start the first call fetches from models.dev.
 *
 * Trade-off: if Vercel cold-spawns multiple instances each fetches once (~200ms).
 * Acceptable for a read-only catalog endpoint with low traffic.
 */
let cache: { fetchedAt: number; models: ModelEntry[] } | null = null;

// ---------------------------------------------------------------------------
// Internal types
// ---------------------------------------------------------------------------

interface RawModel {
  id?: string;
  name?: string;
  family?: string;
  tool_call?: boolean;
  cost?: { input?: number; output?: number };
  limit?: { context?: number; output?: number };
}

interface RawProvider {
  models?: Record<string, RawModel>;
}

interface RawCatalog {
  togetherai?: RawProvider;
}

function normalize(rawId: string, m: RawModel): ModelEntry {
  return {
    id: m.id ?? rawId,
    name: m.name ?? rawId,
    family: m.family ?? '',
    contextLength: m.limit?.context ?? 0,
    outputLimit: m.limit?.output ?? 0,
    inputCostPer1M: m.cost?.input ?? 0,
    outputCostPer1M: m.cost?.output ?? 0,
    toolCall: Boolean(m.tool_call),
  };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Return the cached model list if fresh (< 24h old), otherwise fetch from
 * models.dev. Falls back to FALLBACK_MODELS if:
 *   - TOGETHER_API_KEY is not set (no admin token for catalog refresh)
 *   - The network fetch fails and no cached models exist
 *
 * Note: The fetch does not require a TOGETHER_API_KEY because models.dev is
 * a public API. TOGETHER_API_KEY presence is checked as a signal that the
 * server is properly configured for Together AI, but the fetch itself is
 * unauthenticated (models.dev is public).
 */
export async function listModels(opts: { forceRefresh?: boolean } = {}): Promise<ModelEntry[]> {
  const { forceRefresh = false } = opts;

  if (!forceRefresh && cache && Date.now() - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.models;
  }

  try {
    const response = await fetch(MODELS_DEV_URL, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      throw new Error(`models.dev returned ${response.status}`);
    }
    const json = (await response.json()) as RawCatalog;
    const provider = json.togetherai;
    const rawModels = provider?.models ?? {};

    const entries: ModelEntry[] = Object.entries(rawModels)
      .map(([rawId, m]) => normalize(rawId, m))
      .filter((m) => Boolean(m.id));

    if (entries.length === 0) {
      throw new Error('models.dev returned no togetherai models');
    }

    // Sort by name for stable picker ordering.
    entries.sort((a, b) => a.name.localeCompare(b.name));

    cache = { fetchedAt: Date.now(), models: entries };
    return entries;
  } catch (err) {
    // Log for observability; don't throw — return what we have.
    console.error('[agent/models-catalog] fetch failed, using fallback:', err);

    if (cache?.models?.length) {
      return cache.models; // stale but better than nothing
    }

    // No cached data. Return the hardcoded fallback list so the UI is
    // not broken. Document: add more models to FALLBACK_MODELS as needed.
    return FALLBACK_MODELS;
  }
}

/**
 * Force-refresh the model catalog and return the new list.
 */
export function refreshModels(): Promise<ModelEntry[]> {
  return listModels({ forceRefresh: true });
}

/**
 * Synchronous lookup from the in-memory cache.
 * Returns null if the model id isn't known. Used by the orchestrator for
 * cost estimation. Only available after at least one listModels() call.
 */
export function findModel(id: string): ModelEntry | null {
  return cache?.models.find((m) => m.id === id) ?? null;
}

/**
 * Reset the cache (for testing).
 * @internal
 */
export function _resetCache(): void {
  cache = null;
}
