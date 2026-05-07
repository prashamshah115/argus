# FMP — Financial Statements

Base: `https://financialmodelingprep.com/stable`

All statement endpoints accept the same params:

| Param | Notes |
|---|---|
| `symbol` | required, e.g. `AAPL` |
| `period` | `annual` (default) or `quarter` |
| `limit` | integer |

Returns most-recent-first array.

## Income statement — VERIFIED

`GET /income-statement?symbol=<TICKER>&period=<annual|quarter>&limit=<n>`

```bash
curl "$B/income-statement?symbol=AAPL&period=annual&limit=1&apikey=$K"
```

Key fields: `date`, `fiscalYear`, `period`, `revenue`, `costOfRevenue`,
`grossProfit`, `researchAndDevelopmentExpenses`, `generalAndAdministrativeExpenses`,
`sellingAndMarketingExpenses`, `operatingExpenses`, `operatingIncome`,
`interestIncome`, `interestExpense`, `incomeBeforeTax`, `incomeTaxExpense`,
`netIncome`, `eps`, `epsDiluted`, `weightedAverageShsOut`, `weightedAverageShsOutDil`,
`ebitda`, `cik`, `filingDate`, `acceptedDate`.

## Balance sheet — VERIFIED

`GET /balance-sheet-statement?symbol=<TICKER>&period=<annual|quarter>&limit=<n>`

```bash
curl "$B/balance-sheet-statement?symbol=AAPL&period=annual&limit=1&apikey=$K"
```

Key fields: `cashAndCashEquivalents`, `shortTermInvestments`,
`cashAndShortTermInvestments`, `netReceivables`, `inventory`, `totalCurrentAssets`,
`propertyPlantEquipmentNet`, `goodwill`, `intangibleAssets`, `longTermInvestments`,
`taxAssets`, `totalNonCurrentAssets`, `totalAssets`, `accountPayables`,
`shortTermDebt`, `taxPayables`, `deferredRevenue`, `totalCurrentLiabilities`,
`longTermDebt`, `totalNonCurrentLiabilities`, `totalLiabilities`,
`commonStock`, `retainedEarnings`, `totalStockholdersEquity`,
`totalDebt`, `netDebt`.

## Cash flow statement — VERIFIED

`GET /cash-flow-statement?symbol=<TICKER>&period=<annual|quarter>&limit=<n>`

```bash
curl "$B/cash-flow-statement?symbol=AAPL&period=annual&limit=1&apikey=$K"
```

Key fields: `netIncome`, `depreciationAndAmortization`, `deferredIncomeTax`,
`stockBasedCompensation`, `changeInWorkingCapital`, `accountsReceivables`,
`inventory`, `accountsPayables`, `otherWorkingCapital`, `operatingCashFlow`,
`investmentsInPropertyPlantAndEquipment`, `acquisitionsNet`, `purchasesOfInvestments`,
`salesMaturitiesOfInvestments`, `investingActivities`, `debtRepayment`,
`commonStockIssued`, `commonStockRepurchased`, `dividendsPaid`,
`financingActivities`, `freeCashFlow`, `capitalExpenditure`.

## TTM versions — VERIFIED

Trailing-twelve-months as of latest reported quarter — single object per symbol.

```bash
curl "$B/income-statement-ttm?symbol=AAPL&apikey=$K"
curl "$B/balance-sheet-statement-ttm?symbol=AAPL&apikey=$K"
curl "$B/cash-flow-statement-ttm?symbol=AAPL&apikey=$K"
```

Same field shape as the period statements, with `period` set to the most-recent
quarter (e.g. `Q2`) and `date` set to the quarter end.

## As-reported (raw XBRL) — VERIFIED

For when you need the exact GAAP/IFRS line items as filed (lowercase, technical
names matching the SEC concept):

```bash
curl "$B/income-statement-as-reported?symbol=AAPL&limit=1&apikey=$K"
curl "$B/balance-sheet-statement-as-reported?symbol=AAPL&limit=1&apikey=$K"
curl "$B/cash-flow-statement-as-reported?symbol=AAPL&limit=1&apikey=$K"
curl "$B/financial-statement-full-as-reported?symbol=AAPL&limit=1&apikey=$K"
```

The `data` object holds dozens of XBRL concepts:

```json
[{ "symbol": "AAPL", "fiscalYear": 2025, "period": "FY",
   "date": "2025-09-26",
   "data": { "revenuefromcontractwithcustomerexcludingassessedtax": 416161000000,
             "costofgoodsandservicessold": 220960000000,
             "grossprofit": 195201000000, ... } }]
```

`financial-statement-full-as-reported` returns the entire XBRL tree
(income + balance + cashflow + cover-page metadata) in one document.

## Revenue segmentation — VERIFIED

`GET /revenue-product-segmentation?symbol=<T>&period=<>&limit=<n>` — revenue
broken out by product line.

`GET /revenue-geographic-segments?symbol=<T>&period=<>&limit=<n>` — revenue by
geography (often returns `[]` even on tickers that report it; product
segmentation is the more reliable of the two).

```bash
curl "$B/revenue-product-segmentation?symbol=AAPL&period=annual&limit=2&apikey=$K"
```

```json
[{ "symbol": "AAPL", "fiscalYear": 2025, "period": "FY",
   "date": "2025-09-27",
   "data": { "Mac": 33708000000,
             "Service": 109158000000,
             "Wearables, Home and Accessories": 35686000000,
             "iPhone": 217201000000,
             "iPad": 26408000000 } }]
```

## Other statement endpoints (via MCP)

The `mcp__fmp__statements` tool also exposes:

- `latest-financial-statements` — newest statements across all symbols
- `financial-statement-growth` — unified growth row (same as `/financial-growth`)
- `financial-reports-dates` — list of available reports per symbol
- `financial-reports-form-10-k-json` / `financial-reports-form-10-k-xlsx` —
  download the full 10-K as JSON or XLSX

## Defaults & gotchas

- Default `period` is `annual` if omitted.
- Default `limit` is ~5; pass `limit=40` for max history (10 years annual or
  ~10 years quarterly).
- `reportedCurrency` is `null` on the as-reported endpoints — pull it from the
  cleaned versions if you need it.
- `cik` is always zero-padded to 10 chars in the response.
