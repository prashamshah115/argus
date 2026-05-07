# FMP — Analyst Estimates, Targets, Ratings, Grades

Base: `https://financialmodelingprep.com/stable`

## Analyst estimates — VERIFIED

`GET /analyst-estimates?symbol=<T>&period=<annual|quarter>&limit=<n>`

Forward-looking consensus revenue, EBITDA, EBIT, net income, EPS, and SG&A
with low/high/avg per period.

```bash
curl "$B/analyst-estimates?symbol=AAPL&period=annual&limit=2&apikey=$K"
```

```json
[{ "symbol": "AAPL", "date": "2030-09-27",
   "revenueLow": 603886199673, "revenueHigh": 669863291044,
   "revenueAvg": 627849333333,
   "ebitdaLow": 217963638653, "ebitdaHigh": 241777077197, "ebitdaAvg": 226612771236,
   "ebitLow": 202257665557, "ebitHigh": 224355160803,
   "netIncomeLow": ..., "epsLow": ..., "epsAvg": ..., ... }]
```

## Ratings (FMP composite) — VERIFIED

`GET /ratings-snapshot?symbol=<T>` — current letter grade + component scores.

`GET /ratings-historical?symbol=<T>` — daily history (often a single-row response
on the current tier; pass `limit` to expand).

```bash
curl "$B/ratings-snapshot?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "rating": "B+", "overallScore": 3,
#       "discountedCashFlowScore": 3, "returnOnEquityScore": 5,
#       "returnOnAssetsScore": 5, "debtToEquityScore": 3,
#       "priceToEarningsScore": 2, "priceToBookScore": 1 }]
```

## Price targets — VERIFIED

`GET /price-target-summary?symbol=<T>` — counts and average PT over 1m / 1q / 1y / all-time.

`GET /price-target-consensus?symbol=<T>` — high / low / median / avg PT across
covering analysts.

`GET /price-target-news?symbol=<T>` — feed of PT changes with publisher,
analyst name, old PT, new PT.

```bash
curl "$B/price-target-summary?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "lastMonthCount": 7, "lastMonthAvgPriceTarget": 298,
#       "lastQuarterCount": 12, "lastQuarterAvgPriceTarget": 310.92,
#       "lastYearCount": 56, "lastYearAvgPriceTarget": 288.01,
#       "allTimeCount": 239, "allTimeAvgPriceTarget": 223.39, ... }]

curl "$B/price-target-consensus?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "targetHigh": 350, "targetLow": 253,
#       "targetConsensus": 317.11, "targetMedian": 325 }]
```

`/price-target-latest-news` (market-wide) is **TIER-GATED**.

## Analyst grades / actions — VERIFIED

`GET /grades?symbol=<T>` — recent rating actions (upgrade / downgrade / maintain).

`GET /grades-historical?symbol=<T>` — daily distribution of analyst ratings
(strong buy / buy / hold / sell / strong sell).

`GET /grades-consensus?symbol=<T>` — current snapshot of the distribution +
overall consensus label.

`GET /grades-news?symbol=<T>` — feed of grade changes with old/new grade.

```bash
curl "$B/grades?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2026-05-01",
#       "gradingCompany": "Rosenblatt",
#       "previousGrade": "Neutral", "newGrade": "Neutral",
#       "action": "maintain" }, ...]

curl "$B/grades-consensus?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "strongBuy": 1, "buy": 69, "hold": 33,
#       "sell": 7, "strongSell": 0, "consensus": "Buy" }]
```

`/grades-latest-news` (market-wide feed) is **TIER-GATED**.

## Earnings call transcripts

`GET /earnings-call-transcript?symbol=<T>&year=<YYYY>&quarter=<1-4>` — full text
of a specific call. **Returns `[]` on this key** for many older quarters; tier
gating + transcript availability vary by symbol.

`GET /transcripts-dates?symbol=<T>` — list of available call dates.

`/earnings-call-transcript-latest` (cross-market feed) is **TIER-GATED**.

## Patterns

- Bull/bear PT skew = `(targetHigh − targetLow) / targetConsensus`.
- Recency bias check: compare `lastMonthAvgPriceTarget` vs `lastYearAvgPriceTarget`.
- Use `grades-consensus` to score a watchlist by analyst sentiment.
