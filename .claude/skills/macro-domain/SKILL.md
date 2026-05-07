---
name: macro-domain
description: >
  Macro and commodities data domain — interest_rates (merged treasury yields +
  spreads), inflation, labor market, FRED + FMP economic indicators, EIA
  petroleum data, yfinance commodity futures, and all downstream SDK/UI
  consumers. Use when working on: interest_rates, inflation, labor_market,
  macro_daily/weekly/monthly, commodities_ohlcv_daily/intraday, eia_petroleum,
  FRED API, FMP economic-indicators, yfinance commodity futures, cross-asset
  features, or macro dashboard.
---

# Macro & Commodities Domain (v2)

## Data Source Boundaries

| Provider | Owns | Hybrid coexistence |
|----------|------|--------------------|
| **FMP** | `treasury-rates` (1m-30y curve), CPI, headline UR, GDP/sentiment/retail/housing/payrolls/IP/auto-sales (7 of 16 macro_monthly series), 9 of 25 commodity symbols (`GC=F`, `SI=F`, `BZ=F`, `SB=F`, `CT=F`, `LBR=F`, `LE=F`, `HE=F`, `GF=F`) | Hybrid: `source='fmp'` |
| **FRED** *(gap-fill)* | SOFR/OAS/TIPS, fed funds, AAA/BAA, FSI/NFCI, M2/case-shiller/Sahm/leading-index, participation/AHE/JOLTS, PCE family, inflation expectations | Hybrid: `source='fred'` |
| **EIA** | Petroleum supply/demand/refinery/inventory + refined-energy spot | Single-source |
| **yfinance** | 16 commodity futures FMP doesn't cover (CL/NG/HO/RB/HG/PL/PA/grains/coffee/cocoa) + intraday commodity bars (15m/1h/4h via `interval` enum) | Hybrid `commodities_ohlcv_daily`: `source='yfinance'` |

## ClickHouse tables (v2)

| Table | Cadence | Source | Hybrid |
|-------|---------|--------|--------|
| `interest_rates` | daily | FMP yields + FRED spreads/OAS/TIPS/fed funds | **yes** |
| `inflation` | monthly | FMP cpi + FRED cpi_core/pce | **yes** |
| `inflation_expectations` | daily/monthly | FRED | no |
| `labor_market` | monthly | FMP unemployment + FRED participation/AHE/JOLTS | **yes** |
| `macro_daily` | daily | FRED | no |
| `macro_weekly` | weekly | FRED | no |
| `macro_monthly` | monthly | FMP 7 series + FRED 9 series | **yes** |
| `economic_series` | varies | FRED catchall | no |
| `commodities_ohlcv_daily` | daily | FMP 9 + yfinance 16 | **yes** |
| `commodities_ohlcv_intraday` | 15m/1h/4h | yfinance, single table with `interval` enum | no |
| `eia_petroleum_weekly` | weekly | EIA | no |
| `eia_petroleum_monthly` | monthly | EIA | no |

> **Renames from v1:** `commodities_ohlcv` → `commodities_ohlcv_daily`. Three v1 intraday tables folded into one `commodities_ohlcv_intraday` with `interval` enum. `treasury_yields` + `rates` merged into `interest_rates`. `commodity_prices` (wide spot table) **dropped**.

## Hybrid-table convention

For the 5 hybrids, `source` is in `ORDER BY` so each writer's row coexists per natural key. Read via `_merged` views:

| Hybrid table | Merged view |
|---|---|
| `interest_rates` | `v_interest_rates_merged` |
| `inflation` | `v_inflation_merged` |
| `labor_market` | `v_labor_market_merged` |
| `macro_monthly` | `v_macro_monthly_merged` |
| `commodities_ohlcv_daily` | `v_commodities_ohlcv_daily_merged` |

## v1-compat views (migration 016)

For SDK queries that still reference v1 names: `v_commodity_latest`, `v_commodities_ohlcv_latest`, `v_commodity_returns`, `v_brent_wti_spread` (uses `BZ=F`+`CL=F`), `v_petroleum_supply_demand`, `v_petroleum_stocks_vs_5yr`, `v_opec_share`, `v_persian_gulf_dependency`, plus `commodities_ohlcv` view alias.

## Ingestion

```bash
# FMP primary
just backfill-treasury-fmp --from 1990-01-01 --to 2026-05-06
just backfill-inflation-fmp
just backfill-labor-fmp
just backfill-macro-monthly-fmp
just backfill-commodities-fmp --symbols 'GCUSD,SIUSD'

# FRED gap-fill
just backfill-economy --table macro_daily
just backfill-economy --table macro_weekly
just backfill-economy --table inflation_expectations

# EIA + yfinance
just backfill-commodities --source eia
just backfill-commodities --source yfinance
just commodities-intraday 1h
```

The FMP/yfinance split is enforced by `dataplat.ingestion.fmp._symbol_map` (`YFINANCE_TO_FMP_COMMODITY`, `COMMODITIES_STAY_ON_YFINANCE`).

## SDK queries

| Module | Functions |
|--------|-----------|
| `queries/macro.ts` | getTreasuryYields, getYieldCurve, getYieldCurveTimeSeries, getInflation, getLaborMarket, getInflationExpectations |
| `queries/commodities.ts` | getCommodityOHLCV, getCommodityOHLCVMulti, getCommodityLatest, getCommodityReturns, getCommodityOHLCVInterval, getBrentWTISpread, getPetroleumWeekly, getPetroleumStocksVs5Yr, getOPECShare, getPersianGulfDependency, getCommodityCorrelationMatrix, getCrossAssetCorrelation, getRollingCorrelation, getCommodityEquityLinkage, getCommoditySpreads, getCommoditySeasonality, getCommodityRatios, getCommodityMovers, getCommodityVolatility, getCommodityTickers |
| `queries/eia.ts` *(NEW v2)* | getEIAPetroleumWeekly, getEIAPetroleumWeeklyLatest, getEIAPetroleumMonthly, getOPECShare, getPersianGulfDependency, getPetroleumStocksVs5Yr, getPetroleumSupplyDemand |

## Geopolitical intelligence layer

| Signal | SDK function |
|--------|-------------|
| OPEC production share | `getOPECShare` |
| Persian Gulf dependency | `getPersianGulfDependency` |
| Brent-WTI spread | `getBrentWTISpread` |
| Stocks vs 5-yr avg | `getPetroleumStocksVs5Yr` |

## Files

```
argus-dataplat/
├── src/dataplat/ingestion/
│   ├── fmp/{treasury_yields,inflation,labor_market,macro_monthly,commodities_ohlcv}.py
│   ├── fred/registry.py + backfill.py        # gap-fill writer
│   ├── eia/registry.py + backfill.py
│   └── yfinance/commodities.py
├── src/dataplat/db/migrations/
│   ├── 005_macro.sql, 006_commodities.sql, 007_eia.sql, 016_v1_compat_views.sql
└── sdk/src/queries/macro.ts, commodities.ts, eia.ts
```

## Relationship to other skills

| Skill | Relationship |
|-------|-------------|
| **dataplat** | Schema safety + hybrid table convention |
| **fmp** | FMP `/treasury-rates` and `/economic-indicators` |
| **market-data-domain** | Separate (equity prices) |
| **algo-pipeline** | DEPRECATED in v2 |
| **backfill-operations** | Unified CLI guide |
