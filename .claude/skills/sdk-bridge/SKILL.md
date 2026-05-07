---
name: sdk-bridge
description: >
  End-to-end data access pipeline from ClickHouse to React — creating views, SDK query
  functions, IPC handlers, renderer SDK wrappers, and React hooks. Use when: adding a new
  data access pattern, creating a ClickHouse view, writing an SDK query function, wiring
  IPC between Electron main and renderer, or building a new React hook for data. Also
  triggers for: new query, new view, IPC handler, data hook, SDK function, read-only client.
---

# SDK Bridge

Every data path follows **7 mandatory steps**. Skipping Step 3 or Step 5 means data never reaches the UI — no error, no data.

## 7-Step Pipeline

| # | What | File |
|---|---|---|
| 1 | SQL view / table | `argus-dataplat/src/dataplat/db/migrations/NNN_*.sql` |
| 2 | SDK query function | `argus-dataplat/sdk/src/queries/<domain>.ts` |
| **3** | **Export from package** | **`argus-dataplat/sdk/src/index.ts`** ← most-missed step |
| 4 | IPC handler | `argus/electron/ipc-handlers.ts` |
| **5** | **Add to ALLOWED_CHANNELS** | **`argus/electron/preload.ts`** ← second most-missed step |
| 6 | Renderer wrapper | `argus/src/lib/sdk.ts` |
| 7 | React Query hook | `argus/src/hooks/use-<domain>.ts` |

---

## Step 1 — SQL View

```sql
-- NNN_my_view.sql (increment NNN: check `ls migrations/ | tail -5`)
CREATE VIEW IF NOT EXISTS v_my_domain AS
SELECT
  ticker,
  toString(date)      AS date,       -- ALWAYS cast Date → String
  toString(ts)        AS time,        -- ALWAYS cast DateTime → String
  toFloat64(price)    AS price,       -- cast numeric ClickHouse cols to Float64
  category
FROM some_table;
```

---

## Step 2 — SDK Query Function

```typescript
// argus-dataplat/sdk/src/queries/myDomain.ts
import type { DataPlatClient } from '../client.js';   // .js required (ESM)

export interface MyDataPoint {
  ticker: string;
  date: string;          // always string — ClickHouse Date cast to String
  price: number;
  category: string | null;
}

interface RawRow {               // snake_case matches ClickHouse columns
  ticker: string;
  date: string;
  price: number;
  category: string | null;
}

function mapRow(r: RawRow): MyDataPoint {
  return { ticker: r.ticker, date: r.date, price: r.price, category: r.category };
}

function esc(s: string): string {
  return s.replace(/'/g, "\\'");  // no parameterized binding — always escape manually
}

export async function getMyData(
  client: DataPlatClient,
  params: { ticker: string; start?: string; end?: string },
): Promise<MyDataPoint[]> {
  const filters: string[] = [`ticker = '${esc(params.ticker)}'`];
  if (params.start) filters.push(`date >= '${params.start}'`);
  if (params.end)   filters.push(`date <= '${params.end}'`);

  const sql = `SELECT ticker, toString(date) AS date, toFloat64(price) AS price, category
               FROM v_my_domain WHERE ${filters.join(' AND ')} ORDER BY date`;

  const result = await client.query<RawRow>(sql);  // returns { rows, rowCount, elapsedMs }
  return result.rows.map(mapRow);                   // ALWAYS .rows — not the result itself
}

// Single-row pattern — null-safe:
export async function getMySnapshot(client: DataPlatClient, ticker: string): Promise<MyDataPoint | null> {
  const sql = `SELECT ticker, toString(date) AS date, toFloat64(price) AS price, category
               FROM v_my_domain WHERE ticker = '${esc(ticker)}' ORDER BY date DESC LIMIT 1`;
  const result = await client.query<RawRow>(sql);
  return result.rows[0] ? mapRow(result.rows[0]) : null;
}
```

---

## Step 3 — Export from `sdk/src/index.ts`

```typescript
// argus-dataplat/sdk/src/index.ts — add to the appropriate domain section:
export { getMyData, getMySnapshot } from './queries/myDomain.js';
export type { MyDataPoint } from './queries/myDomain.js';
// Types must be explicitly re-exported (isolatedModules requirement)
```

---

## Step 4 — IPC Handler

```typescript
// argus/electron/ipc-handlers.ts

// 1. Import at top with other @dataplat/sdk imports:
import { /* existing... */ getMyData, getMySnapshot } from '@dataplat/sdk';

// 2. Add inside registerIpcHandlers(ipcMain: IpcMain, client: DataPlatClient):
ipcMain.handle('argus:my-domain:get', async (_e, params) => {
  return getMyData(client, params);        // client is injected — no factory function
});
ipcMain.handle('argus:my-domain:snapshot', async (_e, params) => {
  return getMySnapshot(client, params.ticker);
});
```

**Channel format: `argus:{domain}:{action}` — the `argus:` prefix is mandatory.** See Domain Module Map below for all existing prefixes.

---

## Step 5 — ALLOWED_CHANNELS ⚠️ CRITICAL

**This step is missed constantly. The app will show "Failed to load" with NO useful error if you skip it.**

Add each new channel string to the `ALLOWED_CHANNELS` array in `argus/electron/preload.ts`:

```typescript
// argus/electron/preload.ts

const ALLOWED_CHANNELS = [
  // ... existing channels ...
  'argus:commodities:correlation',
  'argus:my-domain:get',        // ← ADD YOUR NEW CHANNEL HERE
  'argus:my-domain:snapshot',   // ← AND HERE IF YOU HAVE MULTIPLE
  'argus:status:ping',
];
```

**Verification**: After adding, grep to confirm:
```bash
grep 'argus:my-domain:get' argus/electron/preload.ts
# Must return a match, otherwise the channel is NOT allowed
```

**Failure mode**: Channels absent from this list are **silently rejected** — the renderer gets `Error: IPC channel not allowed` but the main process logs nothing. The UI just shows "Failed to load" or empty data.

**Restart required**: preload.ts runs at Electron startup. You MUST restart the app (`Ctrl+C` + `npm run dev`) for changes to take effect — hot reload does NOT apply to preload.

---

## Step 6 — Renderer SDK Wrapper

```typescript
// argus/src/lib/sdk.ts
import type { /* existing... */ MyDataPoint } from '@dataplat/sdk';  // types only, not query fns
export type { MyDataPoint };  // re-export for components

export async function getMyData(params: { ticker: string; start?: string; end?: string }): Promise<MyDataPoint[]> {
  return invoke('argus:my-domain:get', params);  // invoke<T>() helper already at top of file
}
export async function getMySnapshot(ticker: string): Promise<MyDataPoint | null> {
  return invoke('argus:my-domain:snapshot', { ticker });
}
```

---

## Step 7 — React Query Hook

```typescript
// argus/src/hooks/use-my-domain.ts
import { useQuery } from '@tanstack/react-query';
import { getMyData } from '@/lib/sdk';    // always @/lib/sdk, never @dataplat/sdk

export function useMyData(ticker: string | undefined) {
  return useQuery({
    queryKey: ['my-domain', ticker],
    queryFn: () => getMyData({ ticker: ticker! }),
    staleTime: 60_000,
    enabled: !!ticker,    // guard against undefined
  });
}

// Multiple independent sources → Promise.allSettled (partial failure safe):
const settled = <T>(r: PromiseSettledResult<T>): T | null => r.status === 'fulfilled' ? r.value : null;

export function useMyDomainAnalytics(ticker: string) {
  return useQuery({
    queryKey: ['my-domain-analytics', ticker],
    queryFn: async () => {
      const [dataRes, snapRes] = await Promise.allSettled([getMyData({ ticker }), getMySnapshot(ticker)]);
      return { data: settled(dataRes) ?? [], snapshot: settled(snapRes) };
    },
    staleTime: 60_000,
    enabled: !!ticker,
  });
}
```

### staleTime Reference

| Data type | staleTime |
|---|---|
| Options chain, flow, unusual activity | `30_000` |
| Live prices, options analytics | `60_000` |
| Market signals, sparklines | `60_000`–`120_000` |
| Universe, dividends, splits | `300_000` |
| Financials, SEC, macro, yields | `300_000` |

---

## Domain Module Map (v2 — 21 SDK modules)

| IPC prefix | SDK file | Domain |
|---|---|---|
| `argus:ohlcv:*` | `queries/ohlcv.ts` | Price bars, returns, latest |
| `argus:financials:*` | `queries/financials.ts` | Income, balance, cashflow (uses `v_financials_merged`) |
| `argus:universe:*` | `queries/universe.ts` | Ticker metadata, sectors |
| `argus:dividends:*` | `queries/dividends.ts` | Dividend history, calendar |
| `argus:splits:*` | `queries/splits.ts` | Stock splits |
| `argus:macro:*` | `queries/macro.ts` | Yields, inflation, labor (uses `v_*_merged`) |
| `argus:options:*` | `queries/options.ts` | Chains, IV surface, greeks |
| `argus:market:*` | `queries/market.ts` | Movers, treemap, screener |
| `argus:deriv:*` | `queries/derivatives.ts` | IV gauge, PCR, GEX, skew |
| `argus:signals:*` | `queries/signals.ts` | Breadth, 52W highs/lows (v1-compat views) |
| `argus:sec:*` | `queries/sec.ts` | Insider trades, dilution, filings |
| `argus:commodities:*` | `queries/commodities.ts` | OHLCV, returns, brent-wti spread |
| `argus:eia:*` *(NEW v2)* | `queries/eia.ts` | EIA petroleum supply/demand |
| `argus:analyst:*` *(NEW v2)* | `queries/analyst.ts` | Estimates, price targets, grades |
| `argus:calendar:*` *(NEW v2)* | `queries/calendar.ts` | Earnings calendar |
| `argus:cot:*` *(NEW v2)* | `queries/cot.ts` | CFTC Commitments of Traders |
| `argus:gov-trading:*` *(NEW v2)* | `queries/gov-trading.ts` | Senate + House trades |
| `argus:news:*` *(NEW v2)* | `queries/news.ts` | News articles |
| `argus:crypto:*` *(NEW v2)* | `queries/crypto.ts` | BTC/ETH OHLCV daily + intraday |
| `argus:forex:*` *(NEW v2)* | `queries/forex.ts` | EUR/USD etc. OHLCV |
| `argus:indexes:*` *(NEW v2)* | `queries/indexes.ts` | ^GSPC, ^IXIC, ^VIX OHLCV |
| `argus:etf:*` *(NEW v2)* | `queries/etf.ts` | Info, holdings, sector/country weightings, asset exposure |
| `argus:company:*` *(NEW v2)* | `queries/company.ts` | Executives, peers, share float, market cap, M&A, row-level 13D/13G |
| `argus:metrics:*` *(NEW v2)* | `queries/metrics.ts` | FMP-computed: ratios, key metrics, growth, EV, DCF, owner earnings, scores |
---

## Pre-Completion Checklist

Before marking any SDK bridge task complete, verify ALL of these:

```bash
# 1. SDK exports the function
grep 'getMyData' argus-dataplat/sdk/src/index.ts

# 2. IPC handler exists
grep 'argus:my-domain:get' argus/electron/ipc-handlers.ts

# 3. Channel is in ALLOWED_CHANNELS (MOST COMMONLY MISSED)
grep 'argus:my-domain:get' argus/electron/preload.ts

# 4. Renderer SDK wrapper exists
grep 'argus:my-domain:get' argus/src/lib/sdk.ts

# 5. Both build
cd argus-dataplat/sdk && npm run build
cd argus && npx tsc --noEmit
```

If step 3 returns no match, **the feature will not work** — add the channel to preload.ts.

---

## Top 5 Silent-Failure Pitfalls

**1. Channel not in ALLOWED_CHANNELS** — **#1 cause of "Failed to load" errors**:
```typescript
// ❌  Forgot to add 'argus:my-domain:get' to ALLOWED_CHANNELS in preload.ts
//    → UI shows "Failed to load", no console error in main process
//    → Renderer console shows: Error: IPC channel not allowed: argus:my-domain:get

// ✅  ALWAYS grep to verify after adding IPC handler:
//    grep 'argus:my-domain:get' argus/electron/preload.ts
```

**2. Missing `argus:` prefix** — handler registers but preload silently rejects all calls:
```typescript
// ❌  ipcMain.handle('macro:yields', ...)       → rejected, no data
// ✅  ipcMain.handle('argus:macro:yields', ...)
```

**3. Forgot to restart Electron** — preload changes require app restart:
```bash
# ❌  Just saved preload.ts, expecting hot reload to work
# ✅  Ctrl+C the running app, then: npm run dev
```

**3. Date/DateTime not cast to String** — ClickHouse HTTP driver returns a format JS cannot parse; UI shows `NaN` or `Invalid Date`:
```sql
-- ❌  SELECT date FROM t            → JS gets ClickHouse Date type
-- ✅  SELECT toString(date) AS date → safe ISO string
```

**4. Parameterized binding syntax used** — `DataPlatClient` has no binding support; query executes as literal SQL with `{ticker:String}` in it, returning 0 rows:
```typescript
// ❌  client.query(`WHERE ticker = {ticker:String}`, { ticker })
// ✅  client.query(`WHERE ticker = '${esc(ticker)}'`)
```

**5. Accessing result without `.rows`** — `client.query<T>()` returns `QueryResult<T>`, not `T[]`; calling `.map()` on it throws a silent TypeError:
```typescript
// ❌  const rows = await client.query<Row>(sql); return rows.map(mapRow);
// ✅  const result = await client.query<Row>(sql); return result.rows.map(mapRow);
```


> **Read-only**: `DataPlatClient.query()` allows only `SELECT`, `WITH`, `EXPLAIN`. `INSERT / UPDATE / DELETE / ALTER / DROP / CREATE` throw immediately — even in subqueries.
