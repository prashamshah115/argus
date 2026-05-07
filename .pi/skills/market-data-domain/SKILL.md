---
name: market-data-domain
description: >
  Market data domain — daily/minute OHLCV tables, FMP backfill, materialized
  views, universe, and all downstream SDK/UI consumers. Use when working on:
  ohlcv_daily, ohlcv_minute, daily/intraday bars, FMP backfill, price history,
  sparklines, treemaps, screener, market breadth, 52-week signals, ticker data
  hooks, or the universe table.
---

# Market Data Domain (v2)

## Data Source Boundaries

| Provider | Owns | Never Used For |
|----------|------|----------------|
| **FMP** *(primary)* | Daily OHLCV (30 yr depth via `historical-price-eod-full`), dividends, splits, universe enrichment (`/profile`) | Intraday — FMP only retains 30 days of 1-min |
| **TBD intraday provider** | `ohlcv_minute` schema reserved; no writer day-1 | — |

Polygon and Schwab are gone in v2. Polygon 1-min backfill artefacts live in `migrations_v1_archive/` for reference.

## ClickHouse tables (v2)

| Table | Engine | Partition | Order By | Source |
|-------|--------|-----------|----------|--------|
| `ohlcv_daily` | ReplacingMergeTree(ingested_at) | toYear(day) | (ticker, day) | FMP (`source DEFAULT 'fmp'`) |
| `ohlcv_minute` | ReplacingMergeTree(ingested_at) | toYear(timestamp) | (ticker, timestamp) | TBD intraday provider — empty day-1 |
| `ohlcv_5min_mv` | MaterializedView | toYear(bucket) | (ticker, bucket) | Auto from `ohlcv_minute` |
| `ohlcv_15min_mv` | MaterializedView | toYear(bucket) | (ticker, bucket) | Auto from `ohlcv_minute` |
| `ohlcv_1h_mv` | MaterializedView | toYear(bucket) | (ticker, bucket) | Auto from `ohlcv_minute` |
| `ohlcv_daily_mv` | MaterializedView | toYear(day) | (ticker, day) | Auto from `ohlcv_minute` (rollup) |
| **`v_ohlcv_daily_combined`** | VIEW | — | — | UNION FMP base + minute-rollup MV (FMP-preferred for overlap) |
| `universe` | ReplacingMergeTree(ingested_at) | — | ticker | FMP `/profile` |

### v1-compat aliases (migration 016)

For SDK code that still uses v1 names:
- `ohlcv` → `ohlcv_minute`
- `ohlcv_daily_combined` → `v_ohlcv_daily_combined`

### `ohlcv_daily` schema (v2)

```sql
ticker          LowCardinality(String),
day             Date,
open            Float64                CODEC(Delta, ZSTD(3)),
high            Float64                CODEC(Delta, ZSTD(3)),
low             Float64                CODEC(Delta, ZSTD(3)),
close           Float64                CODEC(Delta, ZSTD(3)),
adj_close       Nullable(Float64)      CODEC(Delta, ZSTD(3)),
volume          UInt64                 CODEC(Delta, ZSTD(3)),
vwap            Nullable(Float64)      CODEC(Delta, ZSTD(3)),
transactions    Nullable(UInt32)       CODEC(Delta, ZSTD(3)),
change_percent  Nullable(Float64)      CODEC(ZSTD(3)),
source          LowCardinality(String) DEFAULT 'fmp',
ingested_at     DateTime DEFAULT now() CODEC(Delta, ZSTD(3))
```

### `universe` schema (v2 — FMP-enriched)

Adds these columns over the v1 shape: `industry`, `shares_outstanding`, `country`, `currency`, `is_etf`, `is_actively_trading` (renamed from `active`).

## Interval → source mapping

| Interval | Source |
|----------|--------|
| `1m` | `ohlcv_minute` (or `ohlcv` alias) |
| `5m` / `15m` / `1h` | `ohlcv_5min_mv` / `ohlcv_15min_mv` / `ohlcv_1h_mv` (auto from minute) |
| `1d` | `v_ohlcv_daily_combined` |
| `1w` / `1mo` / `3mo` / `1y` / `5y` / `max` | `v_ohlcv_daily_combined` with on-the-fly bucketed `argMin/max/min/argMax/sum` |

## Ingestion

```bash
just backfill-daily-fmp --tickers AAPL --years 30
just backfill-daily-fmp --universe spy --years 30
just backfill-daily-fmp --universe all --concurrency 12
just backfill-universe-fmp --universe spy
```

## Views

Equity dashboard views (recreated in migration 016 as v2 shims):

- `v_market_breadth` — daily advancer/decliner counts + avg change
- `v_52w_highs` / `v_52w_lows` — tickers at 52-week extremes
- `v_52w_hilo_counts` — aggregate counts
- `v_dividend_changes` — YoY dividend deltas
- `v_notable_insider_buys` — officer/director buys ≥ $50K, last 14d
- `v_upcoming_dividends` — ex-dividend dates next 7d

## SDK queries

| Module | Functions |
|--------|-----------|
| `queries/ohlcv.ts` | getOHLCV, getOHLCVMulti, getReturns, getLatestPrices |
| `queries/market.ts` | getTopMovers, getMostActive, getSectorPerformance, getSparkline, getSparklines, getTreemapData, getMomentumVelocity, getScreenerData, getCorrelationMatrix, getRotationData |
| `queries/signals.ts` | getMarketBreadth, get52WeekHighLowCounts, get52WeekHighs, get52WeekLows, getDividendChanges, getNotableInsiderBuys, getUpcomingDividends |
| `queries/universe.ts` | getUniverse, searchTickers, getTicker, getSectors, getTickersBySector |

## Files

```
argus-dataplat/
├── src/dataplat/ingestion/fmp/
│   ├── ohlcv_daily.py, universe.py, dividends.py, stock_splits.py
│   └── ohlcv_minute.py        # Stub — schema reserved
├── src/dataplat/db/migrations/
│   ├── 000_universe.sql, 001_equity_prices.sql, 002_corporate_actions.sql
│   └── 016_v1_compat_views.sql
└── sdk/src/queries/
    ├── ohlcv.ts, market.ts, signals.ts, universe.ts, dividends.ts, splits.ts
```

## Relationship to other skills

| Skill | Relationship |
|-------|-------------|
| **dataplat** | Schema safety, query patterns, pipeline interface |
| **fmp** | FMP API endpoint reference |
| **options-domain** / **financials-domain** / **macro-domain** | Separate tables |
| **backfill-operations** | Unified backfill CLI guide |
| **sdk-bridge** | View → SDK → IPC → hook pipeline |
