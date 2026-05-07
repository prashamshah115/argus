---
name: dataplat
description: >
  Argus DataPlat — the separated Python data platform (ClickHouse). Covers
  cross-cutting concerns: schema safety, pipeline patterns, data source
  boundaries, hybrid table convention, migration conventions. Domain-specific
  details live in domain skills (market-data-domain, options-domain,
  financials-domain, macro-domain). Use this skill for: schema rules,
  ensure_schema, pipeline interface, Polars conventions, ClickHouse insert
  patterns, hybrid-table reads, or when working across multiple data domains.
---

# DataPlat Skill (v2)

## Repo Location

```
/Users/eshaan/projects/3Epsilon/argus-dataplat/
```

Architecture documents: `tasks/db-redesign.md` (full schema spec), `tasks/db-rebuild-plan.md` (execution log), `docs/VISION.md`.

## Data Source Boundaries (v2)

| Provider | Owns | Never Used For |
|----------|------|----------------|
| **FMP** *(primary)* | Daily OHLCV (30 yr), dividends, splits, treasury rates, CPI, headline UR, GDP/sentiment/retail/housing/payrolls/IP/auto-sales, profile/universe enrichment, Form 4 insider trades, SEC filings list, financial statements (39 core cols), institutional aggregates, 9 commodity symbols, **+ Premium additions: analyst estimates/targets/grades, earnings calendar, COT, Senate/House trades, news, crypto/forex/indexes OHLCV, ETF info/holdings/weightings/asset-exposure, executive comp, peers, share float, market cap history, M&A, row-level 13D/13G beneficial ownership, FMP-computed metrics (ratios/key-metrics/growth/EV/DCF/owner-earnings/scores)** | Intraday equity data — FMP only retains 30 days |
| **ThetaData** | Historical options backfill (EOD greeks, tick trades + NBBO) | Ongoing options stream |
| **FRED** *(gap-fill, hybrid)* | SOFR/OAS/TIPS, FSI/NFCI, M2/case-shiller/Sahm/leading-index, participation/AHE/JOLTS, inflation expectations, PCE family | Series FMP covers (CPI headline, treasury rates, GDP, unemployment, etc.) |
| **SEC EDGAR** *(gap-fill, hybrid)* | 27 specialised dilution/warrants/convertibles/options-pool cols on `financials`, 8-K item-code parsing into `material_events` | Form 4 insider trades, basic statement cols, filing-list metadata (FMP primary) |
| **EIA** | Petroleum supply/demand/refinery/inventory | — (no FMP equivalent) |
| **yfinance** | 16 commodity futures FMP doesn't cover (CL/NG/HO/RB/HG/PL/PA/grains/coffee/cocoa) + intraday commodity bars (15m/1h/4h via `interval` enum) | Symbols FMP covers (gold, silver, Brent, sugar, cotton, lumber, livestock) |

> **Polygon and Schwab are gone in v2.** Their artefacts live in `migrations_v1_archive/` for reference.

## Hybrid table convention (v2)

Tables with multiple writers — **`financials`, `interest_rates`, `inflation`, `labor_market`, `macro_monthly`, `commodities_ohlcv_daily`** — carry `source LowCardinality(String)` **as part of `ORDER BY`** so each writer's row coexists per natural key. Read via `_merged` views:

| Hybrid table | Merged view |
|---|---|
| `financials` | `v_financials_merged` |
| `interest_rates` | `v_interest_rates_merged` |
| `inflation` | `v_inflation_merged` |
| `labor_market` | `v_labor_market_merged` |
| `macro_monthly` | `v_macro_monthly_merged` |
| `commodities_ohlcv_daily` | `v_commodities_ohlcv_daily_merged` |

Merged views use `max()` coalesce — each writer fills disjoint columns and `max(NULL, value) = value` in ClickHouse.

Single-source tables put `source` as a regular column with a `DEFAULT`. Common values: `'fmp'`, `'sec_edgar'`, `'fred'`, `'eia'`, `'yfinance'`, `'thetadata'`.

The `v_ohlcv_daily_combined` view UNIONs FMP base + minute rollup MV (FMP-preferred for overlap) — canonical equity-price read path.

## v1-compat layer (migration 016)

Many SDK queries still reference v1 view names. Migration 016 recreates them as v2 shims:

- **Equity dashboard:** `v_market_breadth`, `v_52w_*`, `v_dividend_changes`, `v_notable_insider_buys`, `v_upcoming_dividends`
- **SEC:** `v_dilution_snapshot`, `v_dilution_timeseries`, `v_filings_*`, `v_insider_buys_sells`, `v_insider_monthly`, `v_events_timeline`, `v_institutional_latest` (column-mapped)
- **Commodities:** `v_commodity_latest`, `v_commodity_returns`, `v_brent_wti_spread`, `v_petroleum_*`, `v_opec_share`, `v_persian_gulf_dependency`
- **Table aliases:** `ohlcv` → `ohlcv_minute`, `commodities_ohlcv` → `commodities_ohlcv_daily`, `ohlcv_daily_combined` → `v_ohlcv_daily_combined`

## Schema Safety (NO EXCEPTIONS)

- **Every pipeline that writes to ClickHouse MUST call `ensure_schema()` before the first insert.**
- Import from `dataplat.db.migrate`, call once at the top of any `run_*()` entry point.
- New pipelines without `ensure_schema()` are rejected.

## Query Patterns (NO EXCEPTIONS)

- **If a query will be reused, it MUST be a ClickHouse view.** Ad-hoc `rawQuery()` is for exploration only.
- **Full pipeline for a new data access pattern:** (1) ClickHouse view via migration → (2) SDK query function → (3) IPC handler → (4) Renderer SDK wrapper → (5) React hook. See `sdk-bridge` skill.

## Technology Choices

- **Daily-base + reserved minute table.** `ohlcv_daily` is FMP (30 yr); `ohlcv_minute` is the minute-resolution base. Coarser bars are auto-aggregated MVs over `ohlcv_minute`.
- **ZSTD + Delta compression:** `CODEC(Delta, ZSTD(3))` on numeric time-series; `CODEC(ZSTD(3))` on greeks/IV/non-monotonic numerics.
- **Polars everywhere.** Pandas is NEVER imported. Only `.to_pandas()` at insert boundary if needed.
- **uv** for packages. No pip, poetry, conda.
- **pydantic-settings** for config. No `python-dotenv` direct.

## Pipeline Interface

```python
class IngestPipeline(ABC):
    def extract(self, **params) -> list[dict]: ...
    def transform(self, raw: list[dict]) -> pl.DataFrame: ...
    def load(self, df: pl.DataFrame) -> int: ...
    def run(self, **params) -> int:
        raw = self.extract(**params)
        df = self.transform(raw)
        return self.load(df)
```

## ClickHouse Insert (Polars → Arrow)

```python
# Preferred: zero-copy Arrow path
ch_client.insert_arrow("ohlcv_daily", df.to_arrow())

# Fallback: pandas bridge (only if insert_arrow has issues)
ch_client.insert_df("ohlcv_daily", df.to_pandas())
```

## Domain Skills

| Skill | Domain |
|-------|--------|
| **market-data-domain** | `ohlcv_daily`, `ohlcv_minute`, MVs, universe, FMP backfill |
| **options-domain** | `option_chains`, `option_trades`, ThetaData |
| **financials-domain** | 74-col `financials` (FMP+EDGAR hybrid), SEC filings, insider, institutional, material events |
| **macro-domain** | `interest_rates` (merged), inflation, labor, macro_*, commodities, EIA, FRED |
| **backfill-operations** | Unified backfill CLI guide |
| **sdk-bridge** | ClickHouse view → SDK → IPC → React hook pipeline |
| **algo-pipeline** | DEPRECATED in v2 |
| **fmp** | FMP API endpoint reference |

## Project Structure

```
argus-dataplat/
├── pyproject.toml
├── docker-compose.yml              # ClickHouse
├── justfile                        # Task runner — `just --list`
├── sdk/                            # TypeScript SDK — 21 query modules
│   └── src/queries/                # One module per data domain
├── src/dataplat/
│   ├── config.py                   # pydantic-settings
│   ├── db/
│   │   ├── client.py               # ClickHouse client factory
│   │   ├── migrate.py              # Migration runner
│   │   ├── migrations/             # v2 DDL: 000-016 (17 files)
│   │   └── migrations_v1_archive/  # Frozen v1 reference (read-only)
│   ├── ingestion/                  # Per-source ingestion pipelines
│   │   ├── fmp/                    # PRIMARY — covers most domains
│   │   ├── thetadata/              # Historical options
│   │   ├── edgar/                  # SEC EDGAR gap-fill
│   │   ├── fred/                   # FRED gap-fill
│   │   ├── eia/                    # EIA petroleum
│   │   └── yfinance/               # 16 commodity futures + intraday
│   ├── transforms/                 # Polars transform + validation
│   └── cli/                        # CLI entry points
└── tests/
```

## Rate Limiting

| Source | Limit | Implementation |
|--------|-------|----------------|
| FMP (Premium) | 750 req/min | Token-bucket limiter in `_client.py` |
| SEC EDGAR | 10 req/sec | Rate-limited client (UA header required) |
| ThetaData | Unlimited | Bounded by ThetaTerminal speed |
| FRED / EIA / yfinance | per-call | Generous; no hard limit |

## Relationship to Other Skills

| Skill | Relationship |
|-------|-------------|
| **domain skills** | Domain-specific schema, ingestion, SDK details |
| **sdk-bridge** | 5-step pipeline from view to React hook |
| **backfill-operations** | Unified CLI reference |
| **fmp** | Underlying API endpoint reference |
