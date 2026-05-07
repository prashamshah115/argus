---
name: typescript-best-practices
description: >
  TypeScript coding standards and conventions for the Argus project. Load before writing
  or modifying any TypeScript — IPC handlers, hooks, components, utilities, config.
  Covers the actual 3-file Electron architecture, IPC pipeline, React Query hook patterns,
  and Argus-specific conventions. Applies to argus/electron/ and argus/src/.
---

# TypeScript Best Practices — Argus

## Project Structure

```
argus/                         # Electron app
├── electron/                  # Main process — exactly 3 files
│   ├── main.ts                # App init: creates window, loads .env via dotenv, calls registerIpcHandlers()
│   ├── ipc-handlers.ts        # ALL IPC handlers in one flat file — no domains/, no core/, no tRPC
│   └── preload.ts             # contextBridge: exposes window.argus.invoke() to renderer
├── src/                       # React renderer (Vite + React 19)
│   ├── lib/sdk.ts             # Typed renderer bridge — wraps window.argus.invoke() with @dataplat/sdk types
│   ├── hooks/use-*.ts         # React Query hooks — call src/lib/sdk.ts functions
│   ├── pages/                 # Route components
│   └── components/            # Shared UI components
└── tsconfig.json / tsconfig.electron.json

argus-dataplat/
└── sdk/                       # @dataplat/sdk — all ClickHouse types + query functions
```

**No tRPC, no `electron/domains/`, no `electron/core/`, no `@argus/types`.**
All types come from `@dataplat/sdk`. Transport is flat Electron IPC.

---

## Strict Mode — Non-Negotiable

Both `tsconfig.json` and `tsconfig.electron.json` use identical flags:

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "forceConsistentCasingInFileNames": true,
  "isolatedModules": true,
  "skipLibCheck": true,
  "moduleResolution": "bundler",
  "target": "ES2022",
  "module": "ES2022"
}
```

`noUncheckedIndexedAccess`: array index returns `T | undefined` — forces null checks. Never remove it.

---

## Type Design

**`interface` for shapes; `type` for unions, intersections, mapped types.**
**No `any`** — use `unknown` at trust boundaries and narrow with type guards.
**Discriminated unions for state machines:**

```ts
type FetchState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; error: Error };

// satisfies for typed constants
const TIMEFRAMES = ['1D', '1W', '1M', '3M', '1Y'] as const satisfies string[];
```

**Always use `import type` for type-only imports:**
```ts
import type { Mover, ChainRow, TreasuryYield } from '@dataplat/sdk';
```

---

## Dependencies

**What IS in the project:**

| Package | Purpose |
|---------|---------|
| `@dataplat/sdk` | Domain types + ClickHouse query functions — source of truth |
| `@tanstack/react-query` v5 | All async data fetching + caching |
| `@tanstack/react-table` | Headless table logic |
| `@tanstack/react-virtual` | Row virtualization (padding-spacer pattern) |
| `@radix-ui/*` | Headless UI: Dialog, Tabs, Tooltip, ToggleGroup, Popover |
| `lucide-react` | Icons (`strokeWidth={1.8}`) |
| `recharts` | Analytics charts (bar, line, area) |
| `lightweight-charts` | Financial OHLCV candlestick charts |
| `d3` | Treemaps, IV surface heatmaps |
| `react-router-dom` v7 | Client-side routing |
| `framer-motion` | Animation |
| `nuqs` | URL query params ↔ React state |
| `sonner` | Toast notifications |
| `cmdk` | Command palette (⌘K) |
| `clsx` + `tailwind-merge` | Class composition |
| `date-fns` | Date utilities |
| `dotenv` | Loads `.env` in `main.ts` |

**Not in the project:** `tRPC`, `ky`, `axios`, `@argus/types`, `TTLCache`, `zod` (renderer-side).
Caching = React Query `staleTime`/`gcTime` only.

---

## IPC Pipeline — The Actual Architecture

Data flows through 4 layers:

### 1 — `@dataplat/sdk`
All domain types + query functions. Import: `import type { Mover } from '@dataplat/sdk'`.

### 2 — `electron/ipc-handlers.ts`
Single flat file. Handler pattern:

```ts
ipcMain.handle('argus:market:movers', async (_e, params) => {
  return getTopMovers(client, params);
});
```

Channel format: **`argus:{domain}:{action}`** (e.g. `argus:ohlcv:get`, `argus:options:chain`, `argus:sql:query`)

### 3 — `electron/preload.ts`
`contextBridge.exposeInMainWorld('argus', { invoke })` with allowlist validation.
Must use `require()` — ESM `import` is not supported in sandboxed preload.

### 4 — `src/lib/sdk.ts`
Typed renderer bridge. Wraps every channel:

```ts
async function invoke<T>(channel: string, data?: unknown): Promise<T> {
  return window.argus.invoke(channel, data) as Promise<T>;
}

export async function getTopMovers(
  direction: 'gainers' | 'losers',
  limit?: number,
): Promise<Mover[]> {
  return invoke('argus:market:movers', { direction, limit });
}
```

---

## React Data Hooks

One hook per domain concern, wrapping `src/lib/sdk.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { getTopMovers, getSectorPerformance } from '@/lib/sdk';

export function useTopMovers(direction: 'gainers' | 'losers') {
  return useQuery({
    queryKey: ['movers', direction],
    queryFn: () => getTopMovers(direction),
    staleTime: 60_000,
  });
}

// Parallel — use Promise.all in queryFn
export function useDashboardData() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: () => Promise.all([getTopMovers('gainers', 5), getSectorPerformance()]),
    staleTime: 60_000,
  });
}
```

`staleTime`: market data `60_000`, macro/slow data `300_000`.
Gate optional params: `enabled: !!ticker`.
Use `Promise.allSettled` when partial failure is acceptable.

---

## Error Handling

IPC errors surface as rejected promises. Consume via React Query's error state in components:

```ts
const { data, error, isLoading } = useTopMovers('gainers');
if (error) return <ErrorBanner message={error.message} />;
```

In `ipc-handlers.ts`, let errors propagate — React Query retries handle transient failures.
Return `[]` / `null` for expected empty states rather than throwing.
Always narrow `unknown` errors: `err instanceof Error ? err.message : 'Unknown error'`.

---

## Async Patterns

```ts
// Always await — no floating promises
const data = await getTopMovers('gainers');

// Parallel when independent
const [ohlcv, financials] = await Promise.all([getOHLCV(params), getFinancials(params)]);

// Guard on component render
if (isLoading) return <Skeleton />;
if (!data) return null;
```

No `.then()` chains. Never ignore async return values.

---

## Naming Conventions

| Concern | Convention | Example |
|---------|-----------|---------|
| Files | `kebab-case.ts` | `use-market-data.ts` |
| Components | `kebab-case.tsx` | `metric-card.tsx` |
| Types / Interfaces | `PascalCase` | `TickerDetail`, `FetchState` |
| Functions / hooks | `camelCase` | `getTopMovers`, `useTopMovers` |
| Constants | `SCREAMING_SNAKE` | `SECTOR_COLORS`, `CHART_THEME` |
| IPC channels | `argus:{domain}:{action}` | `argus:market:movers` |
| React Query keys | `[domain, ...params]` | `['movers', direction]` |

**Functions:** use `const` arrow functions for utilities; `function` declarations for React components.

**Imports:** external packages → `@dataplat/sdk` / `@/lib` → relative. Blank line between groups.
Always use `import type` for type-only imports.

---

## Anti-Patterns

```ts
// ❌ Never use any
const data: any = await invoke('argus:market:movers', params);

// ❌ Never import types from @argus/types — it doesn't exist
import type { Mover } from '@argus/types';  // ❌ phantom package

// ❌ Never reference tRPC, router.ts, service.ts, or electron/domains/
// ❌ Never call window.argus.invoke() directly from components — use src/lib/sdk.ts
// ❌ Never cache manually (TTLCache) — React Query is the caching layer
// ❌ Never read process.env in the renderer — values are injected at build time via Vite
// ❌ Never use require() in src/ (renderer) — ESM only; require() is only valid in preload.ts
```
