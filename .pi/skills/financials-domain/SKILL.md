---
name: financials-domain
description: >
  SEC financials domain — wide financial statements (income/balance/cashflow +
  dilution columns), FMP + SEC EDGAR ingestion, filing views, insider trades,
  institutional summary (FMP per-quarter aggregate) + row-level 13D/13G,
  material events, and all downstream SDK/UI consumers. Use when working on:
  financials table, FMP /income-statement /balance-sheet /cash-flow, SEC EDGAR,
  10-K, 10-Q, 20-F, SEC filings, insider trades, institutional holders,
  material events, 8-K items, dilution snapshot, warrants, convertibles, SBC,
  share buybacks, or financial statement analysis.
---

# Financials Domain (v2)

## Data Source Boundaries

| Provider | Role |
|---|---|
| **FMP** *(primary)* | 39 core income/balance/cashflow cols on `financials`, 5 dilution overlap cols (weighted-avg shares, SBC, buyback $, issuance $); Form 4 insider trades; SEC filings list (form-list metadata); institutional aggregates per ticker × quarter; row-level 13D/13G beneficial ownership; dividends; splits |
| **SEC EDGAR** *(gap-fill, hybrid)* | 27 specialised dilution / warrants / convertibles / options-pool columns on `financials` (rows tagged `source='sec_edgar'`); 8-K item-code parsing into `material_events` |

The `financials` table is HYBRID: rows tagged `source='fmp'` carry the 39 core statement cols + 5 dilution overlap; EDGAR-tagged rows fill the 27 specialised cols. Both writers target the same table; `source` is part of `ORDER BY` so they coexist. Read via `v_financials_merged`.

## ClickHouse tables (v2)

| Table | Source | Hybrid |
|-------|--------|--------|
| `financials` | FMP (44 cols) + EDGAR (27 cols) | **yes** |
| `sec_filings` | FMP `/sec-filings-search/symbol` | no |
| `material_events` | EDGAR (no FMP equivalent for parsed 8-K items) | no |
| `insider_trades` | FMP `/insider-trading/search` | no |
| `institutional_summary` | FMP `/institutional-ownership/symbol-positions-summary` (one row per ticker × quarter) | no |
| `institutional_holders` *(NEW v2)* | FMP `/acquisition-of-beneficial-ownership` (row-level 13D/13G with voting + dispositive power) | no |
| `dividends` | FMP `/dividends` | no |
| `stock_splits` | FMP `/splits` | no |

## v1-compat views (migration 016)

The SDK references several v1-named views; recreated as v2 shims:

- **Dilution / financials:** `v_dilution_snapshot`, `v_dilution_timeseries`, `v_latest_financials`
- **Filings by type:** `v_filings_10k`, `v_filings_10q`, `v_filings_8k`, `v_filings_insider`, `v_filings_institutional`, `v_filings_registration`, `v_filings_prospectus`
- **Insider:** `v_insider_buys_sells`, `v_insider_monthly`
- **Events:** `v_events_timeline` (from `material_events`)
- **Institutional:** `v_institutional_latest` — column-mapped from v2 row-level `institutional_holders` shape

All defined in `src/dataplat/db/migrations/016_v1_compat_views.sql`.

## financials schema (v2 — wide)

**Identifiers** (both writers): ticker, cik, period_start, period_end, fiscal_year, fiscal_period, form_type, filed_date, accession_number

**Income (FMP):** revenue, cost_of_revenue, gross_profit, operating_expenses, operating_income, net_income, basic_eps, diluted_eps, research_and_dev, sga_expenses, income_tax, interest_expense, ebitda

**Balance (FMP):** total_assets, current_assets, noncurrent_assets, total_liabilities, current_liabilities, noncurrent_liabilities, total_equity, retained_earnings, long_term_debt, short_term_debt, cash_and_equivalents, inventory, accounts_receivable, accounts_payable, goodwill

**Cash flow (FMP):** operating_cash_flow, investing_cash_flow, financing_cash_flow, capex, dividends_paid, depreciation_amortization

**Dilution overlap (FMP fills, EDGAR can override):** shares_outstanding, weighted_avg_shares_basic, weighted_avg_shares_diluted, stock_based_compensation, buyback_value, issuance_proceeds

**Specialised dilution (EDGAR only):** shares_issued, buyback_shares, shares_issued_options, shares_issued_rsu_vested, unvested_rsu_shares, antidilutive_shares, dividends_per_share, shares_authorized, preferred_shares_authorized, stock_plan_shares_authorized, buyback_program_authorized, warrants_outstanding, warrant_exercise_price, warrant_shares_callable, warrants_fair_value, warrant_proceeds, convertible_debt, convertible_debt_current, convertible_conversion_price, convertible_conversion_ratio, convertible_debt_proceeds, convertible_debt_repayments, shares_from_conversion, options_outstanding, options_exercisable, options_weighted_avg_price, options_intrinsic_value

**Metadata:** filing_url, source, ingested_at

## Ingestion

```bash
# FMP-primary
just backfill-financials-fmp --tickers AAPL,MSFT --period annual --limit 40
just backfill-financials-fmp --universe spy --period quarter --limit 80
just backfill-sec-filings-fmp --tickers AAPL --from 2024-01-01 --to 2026-05-01
just backfill-insider-fmp --universe spy
just backfill-institutional-fmp --universe spy --start-year 2020 --end-year 2025
just backfill-company-fmp --tickers AAPL --beneficial-ownership   # row-level 13D/13G
just backfill-dividends-fmp --universe spy
just backfill-splits-fmp --universe spy

# SEC EDGAR gap-fill (dilution + 8-K parsing)
just backfill-edgar --financials --tickers NBIS,ARM
just backfill-edgar --filings --universe spy
just backfill-edgar --insider --universe spy --insider-years 3
just backfill-edgar --institutional --universe spy
```

## SDK queries

| Module | Functions |
|--------|-----------|
| `queries/financials.ts` | getFinancials, getIncomeStatement, getBalanceSheet, getCashFlow, getMetric |
| `queries/sec.ts` | getInsiderTrades, getInsiderMonthly, getInstitutionalHolders, getMaterialEvents, getSecFilings, getDilutionSnapshot, getDilutionTimeSeries |
| `queries/dividends.ts` | getDividends, getDividendCalendar |
| `queries/splits.ts` | getSplits |
| `queries/company.ts` *(NEW v2)* | getCompanyExecutives, getCompanyPeers, getShareFloat, getMarketCapHistory, getMergersAcquisitions, getInstitutionalHolders13DG (row-level) |

## Files

```
argus-dataplat/
├── src/dataplat/ingestion/
│   ├── fmp/{financials,sec_filings,insider_trades,institutional_summary,company,dividends,stock_splits}.py
│   └── edgar/{client,financials,filings,insider,institutional,cik_map,concepts}.py
├── src/dataplat/db/migrations/
│   ├── 003_fundamentals.sql
│   ├── 013_company_extras.sql
│   └── 016_v1_compat_views.sql
└── sdk/src/queries/financials.ts, sec.ts, dividends.ts, splits.ts, company.ts
```

## Relationship to other skills

| Skill | Relationship |
|-------|-------------|
| **dataplat** | Hybrid table convention, schema safety |
| **fmp** | FMP financials/insider/institutional endpoint reference |
| **market-data-domain** | Per-share denominators (close × shares) |
| **sdk-bridge** | View → SDK → IPC → hook |
