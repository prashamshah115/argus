# FMP — Ratios, Metrics, Growth & Valuation

Base: `https://financialmodelingprep.com/stable`

All ratio/metric endpoints take `symbol`, optional `period` (`annual` | `quarter`),
and optional `limit`.

## Ratios — VERIFIED

`GET /ratios?symbol=<T>&period=<annual|quarter>&limit=<n>`

Per-period ratios across margins, returns, leverage, liquidity, efficiency,
valuation, dividends.

```bash
curl "$B/ratios?symbol=AAPL&limit=1&apikey=$K"
```

Selected fields: `grossProfitMargin`, `ebitMargin`, `ebitdaMargin`,
`operatingProfitMargin`, `pretaxProfitMargin`, `netProfitMargin`,
`returnOnAssets`, `returnOnEquity`, `returnOnInvestedCapital`,
`currentRatio`, `quickRatio`, `cashRatio`, `debtToEquityRatio`,
`debtToAssetsRatio`, `interestCoverageRatio`, `assetTurnover`,
`inventoryTurnover`, `priceToEarningsRatio`, `priceToBookRatio`,
`priceToSalesRatio`, `priceToFreeCashFlowRatio`, `dividendPayoutRatio`,
`dividendYield`.

## Ratios TTM — VERIFIED

`GET /ratios-ttm?symbol=<T>` — single object, same fields suffixed with `TTM`.

```bash
curl "$B/ratios-ttm?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "grossProfitMarginTTM": 0.4786, "ebitMarginTTM": 0.327,
#       "ebitdaMarginTTM": 0.355, "netProfitMarginTTM": 0.272, ... }]
```

## Key metrics — VERIFIED

`GET /key-metrics?symbol=<T>&period=<>&limit=<n>` — fundamentals beyond statement
fields: enterprise value multiples, working capital, FCF yield, capex/sales,
graham number, etc.

```bash
curl "$B/key-metrics?symbol=AAPL&limit=1&apikey=$K"
```

Selected: `marketCap`, `enterpriseValue`, `evToSales`, `evToOperatingCashFlow`,
`evToFreeCashFlow`, `evToEBITDA`, `netDebtToEBITDA`, `currentRatio`,
`incomeQuality`, `grahamNumber`, `grahamNetNet`, `workingCapital`,
`investedCapital`, `tangibleAssetValue`, `netCurrentAssetValue`,
`averageReceivables`, `averagePayables`, `averageInventory`, `daysSalesOutstanding`,
`daysPayablesOutstanding`, `daysOfInventoryOnHand`, `freeCashFlowPerShare`,
`bookValuePerShare`, `tangibleBookValuePerShare`, `roic`, `roe`, `capexToOperatingCashFlow`.

## Key metrics TTM — VERIFIED

`GET /key-metrics-ttm?symbol=<T>` — TTM-suffixed fields.

## Growth metrics — all VERIFIED

Period-over-period growth rates:

```bash
curl "$B/financial-growth?symbol=AAPL&limit=1&apikey=$K"
curl "$B/income-statement-growth?symbol=AAPL&limit=1&apikey=$K"
curl "$B/balance-sheet-statement-growth?symbol=AAPL&limit=1&apikey=$K"
curl "$B/cash-flow-statement-growth?symbol=AAPL&limit=1&apikey=$K"
```

`financial-growth` is the unified summary: `revenueGrowth`, `grossProfitGrowth`,
`ebitgrowth`, `operatingIncomeGrowth`, `netIncomeGrowth`, `epsgrowth`,
`epsdilutedGrowth`, `weightedAverageSharesGrowth`, `dividendsPerShareGrowth`,
`operatingCashFlowGrowth`, `freeCashFlowGrowth`, plus 3y / 5y / 10y CAGR
fields for revenue, gross profit, EBITDA, etc.

The per-statement growth endpoints prefix every line with `growth`.

## Financial scores — VERIFIED

`GET /financial-scores?symbol=<T>` — Altman Z, Piotroski F, plus ingredients.

```bash
curl "$B/financial-scores?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "altmanZScore": 11.64, "piotroskiScore": 9,
#       "workingCapital": 9473000000, "totalAssets": 371082000000,
#       "retainedEarnings": 12359000000, "ebit": 147722000000,
#       "marketCap": 3983727339000, "totalLiabilities": 264591000000,
#       "revenue": 451442000000 }]
```

## Owner earnings — VERIFIED

`GET /owner-earnings?symbol=<T>` — Buffett-style owner earnings (net income +
D&A − maintenance capex), per period.

```bash
curl "$B/owner-earnings?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "fiscalYear": "2026", "period": "Q2",
#       "averagePPE": 0.135, "maintenanceCapex": 159994500,
#       "ownersEarnings": 28861994500, "growthCapex": -2130994500,
#       "ownersEarningsPerShare": 1.95 }, ...]
```

## Enterprise value — VERIFIED

`GET /enterprise-values?symbol=<T>&period=<>&limit=<n>` — EV components per period.

```bash
curl "$B/enterprise-values?symbol=AAPL&limit=1&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2025-09-27", "stockPrice": 255.46,
#       "numberOfShares": 14948500000, "marketCapitalization": 3818743810000,
#       "minusCashAndCashEquivalents": 35934000000, "addTotalDebt": 112377000000,
#       "enterpriseValue": 3895186810000 }]
```

## Discounted cash flow — VERIFIED

`GET /discounted-cash-flow?symbol=<T>` — basic DCF intrinsic value vs current price.

`GET /levered-discounted-cash-flow?symbol=<T>` — levered (equity) DCF.

```bash
curl "$B/discounted-cash-flow?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2026-05-01", "dcf": 156.68, "Stock Price": 282.50 }]
```

## Historical DCF / rating — VERIFIED (often empty)

`GET /historical-discounted-cash-flow?symbol=<T>&limit=<n>` — DCF history.

`GET /historical-rating?symbol=<T>` — historical letter grade & component scores.

Both return `[]` on this key for many symbols; tier-gated for full history.

## Choosing the right ratio endpoint

| Question | Use |
|---|---|
| Latest snapshot, single number | `ratios-ttm`, `key-metrics-ttm` |
| Trend over years | `ratios?period=annual&limit=10` |
| Quarterly seasonality | `ratios?period=quarter&limit=20` |
| YoY change rates | `financial-growth` |
| Bankruptcy / quality screen | `financial-scores` |
| Intrinsic value | `discounted-cash-flow`, `levered-discounted-cash-flow`, `owner-earnings` |
| EV math (M&A, multiples) | `enterprise-values`, `key-metrics.evToEBITDA` |
