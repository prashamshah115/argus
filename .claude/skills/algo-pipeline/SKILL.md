---
name: algo-pipeline
description: >
  DEPRECATED in v2 — `algo_feature_matrix` and `zbt_breadth` were dropped from
  v2 schema as "not pure data sources" (the user explicitly excluded calculation
  tables when redesigning). This skill is kept for reference if you decide to
  re-add a feature pipeline later.
---

# Algo Pipeline (DEPRECATED in v2)

## Status

**The `algo_feature_matrix` and `zbt_breadth` tables are NOT in the v2 schema.** When the dataplat was rebuilt from migration `000`, the user explicitly excluded calculation/derived tables ("I just want the tables from pure data sources right now"). Anything that was computed FROM raw data — feature engineering output, ZBT signals, PCA components — was dropped.

If you want to bring it back: write a migration `017_algo_features.sql` (or higher) recreating the table, port the feature modules to read from v2 tables (note table renames below), and re-add `just compute-features` to the justfile.

## What changed since v1 (if you re-port the pipeline)

| v1 read source | v2 replacement |
|---|---|
| `option_chains` | `option_chains` (unchanged — same table name + columns) |
| `ohlcv_daily_mv` | `ohlcv_daily_mv` (unchanged), or `v_ohlcv_daily_combined` for full history |
| `treasury_yields` | `interest_rates` (treasury_yields + rates merged in v2) — use `v_interest_rates_merged` |
| `labor_market` | unchanged — use `v_labor_market_merged` for FMP+FRED coalesced |
| `macro_daily` / `macro_weekly` / `macro_monthly` | unchanged structurally; `macro_monthly` is hybrid → `v_macro_monthly_merged` |
| `commodities_ohlcv` | `commodities_ohlcv_daily` (renamed) — or `v_commodities_ohlcv_daily_merged` |

## v1 reference (for re-porting)

The v1 algo pipeline was a `FeatureModule`-based system writing to `algo_feature_matrix`:

- **OptionsFeatures** — iv_rank, iv_current, term_structure_slope, skew_25d, gex_net, gex_sign, put_call_ratio, vol_risk_premium, zero_dte_*
- **EquityFeatures** — overnight_gap, premarket_range, intraday_momentum, realized_vol_5d/20d
- **CrossAssetFeatures** — ret_spy/gld/tlt/hyg/dbc/uup, corr_spy_tlt/gld/hyg_20d
- **MacroFeatures** — real_yield_10y, yield_curve_10y2y/10y3m, cp_stress_spread, hy_oas, vix, financial_stress, financial_conditions, sahm_rule, jobless_claims_*

Plus **PCA compression** to `pc_1`-`pc_10` columns (sklearn PCA, fit on trailing 252 days).

Source code lives in `src/dataplat/algo/features/` (still on disk, but unused in v2). CLI was `src/dataplat/cli/compute_features.py`.

## Files (v1 — currently dormant)

```
argus-dataplat/
├── src/dataplat/algo/features/   # v1 feature modules — runtime broken
└── src/dataplat/db/migrations_v1_archive/
    ├── 029_algo_features.sql  # archived DDL — not applied in v2
    └── 043_zbt_breadth.sql    # archived ZBT detector
```

## Relationship to other skills

| Skill | Relationship |
|---|---|
| **dataplat** | Cross-cutting (would re-apply if pipeline is restored) |
| **options-domain** / **market-data-domain** / **macro-domain** | Source-of-truth tables for feature inputs |
