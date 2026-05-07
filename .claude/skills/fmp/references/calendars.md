# FMP — Earnings, Dividends, Splits, IPO Calendars

Base: `https://financialmodelingprep.com/stable`

## Earnings — VERIFIED (per symbol)

`GET /earnings?symbol=<TICKER>&limit=<n>` — past + scheduled earnings with EPS
and revenue (actual vs estimated).

```bash
curl "$B/earnings?symbol=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "date": "2026-07-30",
   "epsActual": null, "epsEstimated": 1.75,
   "revenueActual": null, "revenueEstimated": 106233500000,
   "lastUpdated": "2026-05-01" },
 { "symbol": "AAPL", "date": "2026-04-30",
   "epsActual": 2.01, "epsEstimated": 1.96,
   "revenueActual": 102345000000, "revenueEstimated": 100123450000,
   "lastUpdated": "2026-04-30" }]
```

## Dividends — VERIFIED (per symbol)

`GET /dividends?symbol=<TICKER>` — full dividend history with key dates.

```bash
curl "$B/dividends?symbol=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "date": "2026-02-09", "recordDate": "2026-02-09",
   "paymentDate": "2026-02-12", "declarationDate": "2026-01-29",
   "adjDividend": 0.26, "dividend": 0.26, "yield": 0.379, "frequency": "Quarterly" }]
```

`adjDividend` is split-adjusted, `dividend` is the raw amount.

## Splits — VERIFIED (per symbol)

`GET /splits?symbol=<TICKER>` — historical splits.

```bash
curl "$B/splits?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2020-08-31",
#       "numerator": 4, "denominator": 1, "splitType": "stock-split" },
#    { "symbol": "AAPL", "date": "2014-06-09",
#       "numerator": 7, "denominator": 1, "splitType": "stock-split" }, ...]
```

## Market-wide calendars — TIER-GATED

The bulk calendar endpoints return `Invalid API KEY` on the current key (paid
plan required):

| Endpoint | What it would return |
|---|---|
| `/dividends-calendar?from=&to=` | every dividend across all tickers in the window |
| `/splits-calendar?from=&to=` | every upcoming split |
| `/earnings-calendar?from=&to=` | every earnings event in the window |
| `/ipos-calendar?from=&to=` | upcoming IPOs |
| `/ipos-disclosure?from=&to=` | IPO S-1/424 filings |
| `/ipos-prospectus?from=&to=` | IPO prospectus links |
| `/earnings-surprises-latest` | latest beats/misses |
| `/price-target-latest-news` | newest analyst PT actions |
| `/grades-latest-news` | newest analyst rating changes |

Workarounds on the current key:
- For "what tickers report this week" — query `/earnings?symbol=...` per ticker
  in your watchlist.
- For "upcoming dividends" — `/dividends?symbol=...` per ticker.
- For "latest grade changes on X" — `/grades-news?symbol=X`.

## Patterns

```python
# Build a custom earnings calendar over a watchlist
import datetime as dt

watch = ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA"]
cutoff = dt.date.today() + dt.timedelta(days=14)

for sym in watch:
    for evt in get("earnings", symbol=sym, limit=4):
        d = dt.date.fromisoformat(evt["date"])
        if dt.date.today() <= d <= cutoff and evt["epsActual"] is None:
            print(f"{evt['date']}  {sym}  est EPS={evt['epsEstimated']}")
```
