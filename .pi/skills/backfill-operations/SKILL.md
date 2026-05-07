---
name: backfill-operations
description: >
  Unified guide for running all data backfill operations in v2 — FMP-primary
  (universe, daily OHLCV, dividends, splits, financials, treasury rates,
  inflation, labor, macro_monthly, sec filings, insider trades, institutional
  aggregates, commodities, analyst, calendar, COT, gov-trading, news,
  crypto/forex/indexes, ETF, company extras, FMP-computed metrics) plus
  ThetaData options, EDGAR gap-fill, FRED gap-fill, EIA petroleum, yfinance.
  Use when: running a backfill, troubleshooting a failure, checking data
  freshness, or understanding what data is in the database.
---

# Backfill Operations (v2)

## v2 Recipe Reference

All recipes live in `argus-dataplat/justfile`. Run `just --list` for a live list.

### FMP primary backfills

| Recipe | Tables written |
|--------|----------------|
| `just backfill-universe-fmp` | `universe` (FMP `/profile`) |
| `just backfill-daily-fmp` | `ohlcv_daily` (FMP `/historical-price-eod-full`, 30 yr) |
| `just backfill-dividends-fmp` | `dividends` |
| `just backfill-splits-fmp` | `stock_splits` |
| `just backfill-treasury-fmp` | `interest_rates` (yields 1m–30y) |
| `just backfill-inflation-fmp` | `inflation` (cpi only — FRED fills core/PCE) |
| `just backfill-labor-fmp` | `labor_market` (unemployment only) |
| `just backfill-macro-monthly-fmp` | `macro_monthly` (7 of 16 series) |
| `just backfill-financials-fmp` | `financials` (39 core cols; EDGAR fills dilution) |
| `just backfill-sec-filings-fmp` | `sec_filings` (form-list metadata) |
| `just backfill-insider-fmp` | `insider_trades` (Form 4) |
| `just backfill-institutional-fmp` | `institutional_summary` (per-quarter aggregate) |
| `just backfill-commodities-fmp` | `commodities_ohlcv_daily` (9 FMP-covered symbols) |
| `just backfill-analyst-fmp` | `analyst_estimates`, `price_target_consensus`, `price_target_changes`, `analyst_grades`, `analyst_grades_consensus` |
| `just backfill-calendar-cot-gov-fmp` | `earnings_calendar`, `cot_reports`, `senate_trades`, `house_trades` |
| `just backfill-news-fmp` | `news_articles` |
| `just backfill-other-assets-fmp` | `crypto_ohlcv_*`, `forex_ohlcv_*`, `indexes_ohlcv_*` |
| `just backfill-etf-fmp` | `etf_info`, `etf_holdings`, `etf_sector_weightings`, `etf_country_weightings`, `etf_asset_exposure` |
| `just backfill-company-fmp` | `company_executives`, `company_peers`, `share_float`, `market_cap_history`, `mergers_acquisitions`, `institutional_holders` (row-level 13D/13G) |
| `just backfill-metrics-fmp` | `financial_ratios`, `financial_ratios_ttm`, `key_metrics`, `key_metrics_ttm`, `growth_metrics`, `enterprise_value`, `dcf_valuation`, `owner_earnings`, `financial_scores` |

### Gap-fill / non-FMP backfills

| Recipe | Source | Tables |
|--------|--------|--------|
| `just backfill-economy --table <name>` | FRED | `macro_daily`, `macro_weekly`, `inflation_expectations`, gap-fill cols on hybrid tables |
| `just backfill-commodities --source eia` | EIA | `eia_petroleum_weekly`, `eia_petroleum_monthly` |
| `just backfill-commodities --source yfinance` | yfinance | `commodities_ohlcv_daily` (16 non-FMP symbols) |
| `just commodities-intraday <interval>` | yfinance | `commodities_ohlcv_intraday` (15m / 1h / 4h via `interval` enum) |
| `just backfill-edgar --financials/--filings/--insider/--institutional` | SEC EDGAR | dilution gap-fill on `financials`, `material_events`, on-demand 13G/13D detail |
| `just backfill-options` | ThetaData v3 | `option_chains` (EOD greeks) |
| `just backfill-option-trades` | ThetaData v3 | `option_trades` (tick + NBBO) |

### Lifecycle

```bash
just up / just down / just reset / just migrate
just ch-stats / just ch-stats-all / just ch-shell / just ch-ping
just thetadata up/down
just options-status
just test / just lint / just fix
```

## What's gone in v2

- `just backfill --source polygon ...` — Polygon dispatcher dropped
- `just backfill --source schwab ...` — Schwab is no longer in this repo
- `just backfill-daily` (Polygon-grouped) — replaced by `just backfill-daily-fmp`
- `just backfill-fundamentals` (Polygon dividends/splits/universe-detail) — replaced by FMP-specific recipes
- `just fetch-universe` (Polygon ticker scraper) — universe now seeded via `backfill-universe-fmp`
- `just commodities-15m/-1h/-4h` (3 separate recipes) — folded into `just commodities-intraday <interval>`
- `just zbt`, `just compute-features` — `zbt_breadth` + `algo_feature_matrix` tables dropped (calculation tables not in v2)

## Data-source layout (v2 — see `dataplat/CLAUDE.md` for the full table)

| Provider | Owns |
|---|---|
| **FMP** *(primary)* | All equity OHLCV (daily 30 yr), dividends, splits, treasury yields, CPI, headline UR, GDP/sentiment/retail/housing/payrolls/IP/auto-sales, financials core (39 cols), SEC filings list, Form 4 insider, institutional aggregates, 9 commodity symbols, analyst, COT, senate/house, news, ETF, company extras, FMP-computed metrics, crypto/forex/indexes OHLCV |
| **ThetaData** | `option_chains` EOD + `option_trades` tick |
| **FRED** *(gap-fill)* | SOFR/OAS/TIPS/M2/Sahm/leading-index/PCE/inflation expectations |
| **SEC EDGAR** *(gap-fill)* | 27 dilution cols on `financials`, 8-K item parsing |
| **EIA** | Petroleum supply/demand/refinery/inventory |
| **yfinance** | 16 commodity futures + intraday commodity bars |

## Environment variables

| Variable | Used by | Required |
|---|---|---|
| `FMP_API_KEY` | All `*-fmp` recipes | Yes |
| `THETADATA_USERNAME` / `THETADATA_PASSWORD` | `backfill-options`, `backfill-option-trades` | For options |
| `FRED_API_KEY` | `backfill-economy` | For macro gap-fill |
| `EIA_API_KEY` | `backfill-commodities --source eia` | For petroleum |
| `SEC_EDGAR_USER_AGENT` | `backfill-edgar` | For EDGAR (SEC requires identifying UA) |

All set in `argus-dataplat/.env`. Polygon and Schwab keys are no longer needed.

## Common patterns

### Universe-scale backfill (5,000 tickers)

FMP rate limit is 750/min on Premium. Per-ticker fanout endpoints take ~7 min × concurrency=12 → ~10 min wall-clock for 30-yr daily across the full universe.

### Single-ticker smoke (E2E test)

```bash
FMP_API_KEY=<key> just backfill-universe-fmp --tickers AAPL
FMP_API_KEY=<key> just backfill-daily-fmp --tickers AAPL --years 1
FMP_API_KEY=<key> just backfill-dividends-fmp --tickers AAPL
FMP_API_KEY=<key> just backfill-splits-fmp --tickers AAPL
FMP_API_KEY=<key> just backfill-financials-fmp --tickers AAPL --period annual --limit 5
just ch-stats
```

## Troubleshooting

- **`Error Message: Invalid API KEY` from FMP** — tier-gated on Basic plan; on Premium, see `tasks/db-redesign.md` §9 for verified probe results.
- **HTTP 402 on FMP** — true premium-tier-required (e.g. `historical-chart/4hour` for indexes). Drop the call.
- **EDGAR rate limiting** — 10 req/sec with UA header. Set `SEC_EDGAR_USER_AGENT="Name name@example.com"` in `.env`.
- **ThetaTerminal not running** — required for options backfill. `just thetadata up` (Java 17+).

## Relationship to other skills

| Skill | Relationship |
|---|---|
| **dataplat** | Schema safety + pipeline conventions |
| **fmp** | Underlying API endpoint reference |
| Domain skills | Per-domain backfill detail |
