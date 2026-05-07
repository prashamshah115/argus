---
name: options-domain
description: >
  Options data domain (v2) — EOD greeks/IV/OI chains, tick-level trades,
  ThetaData backfill, IV surfaces, greeks, open interest, and all downstream
  SDK/UI consumers. Use when working on: option_chains, option_trades,
  greeks, implied volatility, IV surface, open interest, ThetaData API,
  ThetaTerminal, options backfill, put/call ratio, 0DTE features, options
  screener, or options analytics.
---

# Options Domain (v2)

The options layer is the richest signal source in Argus — GEX, dealer hedging pressure, IV regime, unusual activity, flow surface, OI walls. The `option_chains` table is the foundation for every derivatives analytics feature. Run `just ch-stats` for live row counts.

## Data Source Boundaries (v2)

| Provider | Role |
|---|---|
| **ThetaData** | Historical EOD chains + tick-level trades (sole source in v2) |

Schwab and Polygon are gone in v2 (Schwab was never wired up; Polygon was reference-only and is dropped in the rebuild).

## ClickHouse Tables

### `option_chains` — EOD per-contract snapshot

```sql
ENGINE = ReplacingMergeTree(ingested_at)
PARTITION BY toYear(snapshot_date)                -- NOT toYYYYMM(expiration)
ORDER BY (underlying, expiration, strike, put_call, snapshot_date)
```

Columns:
```
underlying, expiration, strike, put_call,
open, high, low, close, volume, trade_count,   -- trade_count (NOT transaction_count)
bid, ask, bid_size, ask_size,
-- 1st order
delta, gamma, theta, vega, rho,
-- 2nd order (ThetaData)
vanna, charm, vomma, veta, epsilon, lambda,
-- 3rd order
vera, speed, zomma, color, ultima,
implied_vol, iv_error,
open_interest, underlying_price,
snapshot_date, source, ingested_at
```

**Higher-order greeks for traders:**
- **vanna** — ∂Δ/∂σ: delta shifts when vol spikes → forces dealer re-hedging
- **charm** — ∂Δ/∂t: delta decay over time → explosive intraday for 0DTE
- **vomma** — ∂vega/∂σ: how vega sensitivity itself changes; matters for vol-of-vol regimes
- **GEX formula**: `gamma × open_interest × 100` per strike; netGamma = callGamma − putGamma

### `option_trades` — Tick-level OPRA trades (v2)

```sql
ENGINE = ReplacingMergeTree(ingested_at)
PARTITION BY toYYYYMM(toDate(trade_timestamp))
ORDER BY (underlying, toDate(trade_timestamp), expiration, strike, put_call, trade_timestamp, sequence)
```

Key columns:
```
underlying, expiration, strike, put_call,
trade_timestamp, sequence,        -- OPRA sequence number — added in v2 to fix ~5% dedup data loss
price, size, exchange, condition,
bid, ask, bid_size, ask_size,
aggressor_side,                   -- Enum8: 'buy'=1 (at/above ask), 'sell'=2, 'mid'=3
trade_date,                       -- MATERIALIZED toDate(trade_timestamp)
notional,                         -- MATERIALIZED price * size * 100
source, ingested_at
```

Coverage: 3 underlyings (SPY, QQQ, IWM) | Sep 2023–Apr 2026

## Backfill & Operations

```bash
just backfill-options --universe sp100 --resume    # EOD chains, resumes from progress file
just backfill-options --tickers AAPL,MSFT
just backfill-option-trades --tickers SPY,QQQ --years 2 --resume

just thetadata up       # start ThetaTerminal (blocks terminal, Java 17+ required)
just thetadata down     # stop

just options-status     # table audit + coverage report
just ch-stats           # live row counts for all tables
```

**ThetaTerminal config**: `argus-dataplat/config.toml` — port 25503, FPSS streaming, MDDS server.

### v3 REST API (port 25503)

| Endpoint | Purpose |
|----------|---------|
| `GET /v3/option/history/greeks/eod?symbol={}&expiration=*` | Full chain greeks (wildcard expiration) |
| `GET /v3/option/history/open_interest?symbol={}&expiration=*&date={}` | OI per contract |
| `GET /v3/option/history/eod?symbol={}&expiration=*` | OHLCV without greeks |

v3 format: dollar strikes, `call`/`put` lowercase, `YYYY-MM-DD` dates, NDJSON.

## SDK Functions

### `queries/options.ts` — Chain, surface, flow

| Function | Description |
|----------|-------------|
| `getOptionChain(client, params)` | Full chain for one underlying + expiration (all greeks) |
| `getExpirations(client, underlying, snapshotDate?)` | Available expirations |
| `getIVSurface(client, params)` | IV by strike × expiration (surface heatmap) |
| `getIVSkew(client, params)` | IV vs strike for one expiration |
| `getGreeksSnapshot(client, params)` | All greeks (1st–3rd order) for one expiration |
| `getIVHistory(client, underlying, strike, expiration, putCall)` | IV time series for one contract |
| `getOpenInterestProfile(client, params)` | OI by strike: callOI vs putOI |
| `getVolumeProfile(client, params)` | Volume by strike: callVolume vs putVolume |
| `getLatestTradeDate(client, underlying)` | Latest date in `option_trades` |
| `getFlowSurface(client, params)` | Net directional flow by strike × expiration (biasRatio −1→+1) |

### `queries/derivatives.ts` — Analytics & intelligence layer

| Function | Description |
|----------|-------------|
| `getATMIVHistory(client, underlying, days?)` | ATM 30-DTE IV daily time series |
| `getIVGauge(client, underlying)` | Current IV with 1Y percentile rank, min/max/avg |
| `getPutCallRatio(client, underlying, days?)` | Daily put/call volume ratio |
| `getGEX(client, underlying, snapshotDate?)` | Net gamma exposure by strike (callGamma − putGamma × OI × 100) |
| `getIVTermStructure(client, underlying, snapshotDate?)` | ATM IV per expiration (vol curve) |
| `getSkewHistory(client, underlying, days?)` | 25-delta skew: OTM put IV − OTM call IV over time |
| `getUnusualActivity(client, underlying, minVolRatio?, minVolume?, limit?)` | Volume ≥ 3× 20-day avg — large bet screener |
| `getVolumeGtOI(client, underlying, minVolume?, limit?)` | Volume > OI = new position (not closing) |
| `getChainTable(client, underlying, expiration)` | Full chain with 20-day avg volume per strike |
| `getHVvsIV(client, underlying, days?)` | 30-day realized HV (from `ohlcv_daily_mv`) vs 30-day ATM IV |
| `getOIWalls(client, underlying, snapshotDate?)` | OI clusters by strike → gamma walls + pin risk |

## Key Domain Concepts

**IV Gauge / IVR**: `getIVGauge` → `percentileRank` — where current IV sits in its 1Y range. IVR < 20 → sell premium; IVR > 80 → buy protection or hedge.

**GEX & dealer hedging**: `getGEX` per strike. `netGamma > 0` → dealers long gamma → buy dips, sell rips → pinning. `netGamma < 0` → dealers short gamma → amplify moves. The gamma flip level (sign change near spot) is a key intraday support/resistance indicator.

**Flow Surface**: `getFlowSurface` aggregates `option_trades.aggressor_side` into bullish/bearish notional per strike×DTE. `biasRatio` is a dark-pool-style directional conviction signal (≥10K notional threshold filters noise).

**Unusual Activity screener**: `getUnusualActivity` (vol > 3× 20-day avg) + `getVolumeGtOI` (vol > existing OI = opening new position, not closing). Classic options flow signal for institutional bets.

**0DTE charm decay**: For same-day expiry, charm (∂Δ/∂t) is extreme intraday. Delta hedges placed at open can dramatically flip by close, amplifying PM volatility.

**25-delta skew**: OTM put IV > OTM call IV = fear premium. Rising skew = market pricing tail risk. `getSkewHistory` tracks this regime over time.

**HV vs IV**: `getHVvsIV` compares realized 30-day vol (log-return std from `ohlcv_daily_mv`) against ATM IV. IV > HV = options rich → sell premium; IV < HV = options cheap → buy vol.

## Views

No dedicated `v_option_*` ClickHouse views exist yet. Analytics use direct aggregation (see `derivatives.ts`). Options features are materialized daily in `algo_feature_matrix` via the algo pipeline (IV rank, skew, GEX, P/C ratio).

## UI Hooks (React)

`use-options-chain`, `use-options-analytics`

## Key Gaps & TODOs

1. **Dedicated option views** — no `v_option_*` views; all analytics via on-demand aggregation.
2. **Expand tick trade underlyings** — only SPY/QQQ/IWM seeded; target: top 20 by volume.
3. **Live snapshots** — v2 has no live options provider wired; ThetaData backfill is the entire source.

## Files

```
argus-dataplat/
├── src/dataplat/ingestion/thetadata/
│   ├── options.py                    # EOD greeks + OI backfill
│   ├── trades.py                     # Tick-level trade backfill
│   ├── client.py                     # HTTP client for v3 REST
│   └── transforms.py                 # ThetaData → Polars transforms
├── src/dataplat/cli/
│   ├── backfill_options.py           # EOD chains CLI
│   └── backfill_option_trades.py     # Tick trades CLI
├── sdk/src/queries/
│   ├── options.ts                    # Chain, surface, flow (10 functions)
│   └── derivatives.ts               # Analytics: IV gauge, GEX, unusual activity (11 functions)
└── argus/src/hooks/
    ├── use-options-chain.ts
    └── use-options-analytics.ts
```

## Relationship to Other Skills

| Skill | Relationship |
|-------|-------------|
| **dataplat** | Schema safety, pipeline interface, data source boundaries |
| **market-data-domain** | `getHVvsIV` joins `ohlcv_daily_mv`; underlying prices for GEX normalization |
| **algo-pipeline** | IV rank, skew, GEX, P/C ratio → `algo_feature_matrix` features |
| **backfill-operations** | Full backfill CLI guide including options commands |
