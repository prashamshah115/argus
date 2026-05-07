import { app } from 'electron';
import Store from 'electron-store';
import type { ModelEntry } from '../../src/types/agent.js';

const MODELS_DEV_URL = 'https://models.dev/api.json';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CachedShape {
  fetchedAt: number;
  models: ModelEntry[];
}

interface CatalogStore {
  modelsCatalog?: CachedShape;
}

let store: Store<CatalogStore> | null = null;

function getStore(): Store<CatalogStore> {
  if (!store) {
    store = new Store<CatalogStore>({
      name: 'agent-models-cache',
      cwd: app.getPath('userData'),
    });
  }
  return store;
}

const FALLBACK_MODELS: ModelEntry[] = [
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

let memoryCache: ModelEntry[] | null = null;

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

export async function listModels(opts: { forceRefresh?: boolean } = {}): Promise<ModelEntry[]> {
  const { forceRefresh = false } = opts;
  const s = getStore();
  const cached = s.get('modelsCatalog');

  if (!forceRefresh && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    memoryCache = cached.models;
    return cached.models;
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
      .filter((m) => m.id);

    if (entries.length === 0) {
      throw new Error('models.dev returned no togetherai models');
    }

    // Sort by name for stable picker ordering.
    entries.sort((a, b) => a.name.localeCompare(b.name));

    s.set('modelsCatalog', { fetchedAt: Date.now(), models: entries });
    memoryCache = entries;
    return entries;
  } catch (err) {
    console.error('[agent/models] fetch failed, falling back:', err);
    if (cached?.models?.length) {
      memoryCache = cached.models;
      return cached.models;
    }
    memoryCache = FALLBACK_MODELS;
    return FALLBACK_MODELS;
  }
}

/**
 * Synchronous lookup against the in-memory cache populated by the most recent
 * listModels() call. Returns null if the model id isn't known. Used by the
 * orchestrator for cost estimation.
 */
export function findModel(id: string): ModelEntry | null {
  if (!memoryCache) {
    const cached = getStore().get('modelsCatalog');
    if (cached?.models) memoryCache = cached.models;
  }
  return memoryCache?.find((m) => m.id === id) ?? null;
}
