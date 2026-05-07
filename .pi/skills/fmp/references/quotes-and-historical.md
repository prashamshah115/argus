# FMP — Quotes & Historical Prices

Base: `https://financialmodelingprep.com/stable`

Symbol conventions: stocks `AAPL`, indexes `^GSPC` `^IXIC` `^DJI`, crypto `BTCUSD`,
forex `EURUSD`, commodities `GCUSD` (gold), `CLUSD` (crude), `SIUSD` (silver).

## Real-time quote — VERIFIED

`GET /quote?symbol=<TICKER>` — full snapshot.

```bash
curl "$B/quote?symbol=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "name": "Apple Inc.", "price": 280.14,
   "changePercentage": 3.23936, "change": 8.79, "volume": 76013740,
   "dayLow": 278.37, "dayHigh": 287.22, "yearHigh": 288.62, "yearLow": 193.25,
   "marketCap": 4112774559600, "priceAvg50": 260.82, "priceAvg200": 235.41,
   "exchange": "NASDAQ", "open": 279.12, "previousClose": 271.35,
   "timestamp": 1777670400 }]
```

## Short quote — VERIFIED

`GET /quote-short?symbol=<TICKER>` — `{symbol, price, change, volume}`.

## Batch quote — VERIFIED

`GET /batch-quote?symbols=AAPL,MSFT,NVDA` — full quotes for many symbols (one call).

`GET /batch-quote-short?symbols=AAPL,MSFT,NVDA` — short variant.

```bash
curl "$B/batch-quote-short?symbols=AAPL,MSFT,NVDA&apikey=$K"
# → [{ "symbol": "AAPL", "price": 280.14, "change": 8.79, "volume": 76013740 },
#    { "symbol": "MSFT", "price": 414.44, "change": 6.66, "volume": 31134780 }]
```

## Aftermarket — VERIFIED

`GET /aftermarket-trade?symbol=<TICKER>` — last extended-hours print.

`GET /aftermarket-quote?symbol=<TICKER>` — bid/ask snapshot.

```bash
curl "$B/aftermarket-quote?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "bidPrice": 279.78, "bidSize": 20,
#       "askPrice": 279.85, "askSize": 2, "volume": 79173549.01,
#       "timestamp": 1777669756000 }]
```

## Performance scorecard — VERIFIED

`GET /stock-price-change?symbol=<TICKER>` — % change over standard windows.

```bash
curl "$B/stock-price-change?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "1D": 3.24, "5D": 2.71, "1M": 9.59, "3M": 7.96,
#       "6M": 3.61, "ytd": 3.05, "1Y": 31.32, "3Y": 65.19, "5Y": 111.36,
#       "10Y": 1096.67, "max": 218162.56 }]
```

## Historical EOD — VERIFIED

Common params: `symbol`, `from` (`YYYY-MM-DD`), `to` (`YYYY-MM-DD`).
Most-recent first.

| Endpoint | Returns |
|---|---|
| `/historical-price-eod/light` | `{date, price, volume}` — minimal |
| `/historical-price-eod/full` | `{date, open, high, low, close, volume, change, changePercent, vwap}` |
| `/historical-price-eod/dividend-adjusted` | `{date, adjOpen, adjHigh, adjLow, adjClose, volume}` |
| `/historical-price-eod/non-split-adjusted` | non-split-adjusted variant |

```bash
curl "$B/historical-price-eod/full?symbol=AAPL&from=2025-01-01&to=2025-01-15&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2025-01-15",
#       "open": 234.64, "high": 238.96, "low": 234.43, "close": 237.87,
#       "volume": 39832000, "change": 3.24, "changePercent": 1.38,
#       "vwap": 236.475 }, ...]
```

Use `dividend-adjusted` for total-return analysis and historical comparisons.
Use `full` for chart display where users expect raw market prints.

## Historical intraday charts — VERIFIED

`GET /historical-chart/<timeframe>?symbol=<T>&from=<date>&to=<date>`

Timeframes: `1min`, `5min`, `15min`, `30min`, `1hour`, `4hour`. All return
OHLCV with `date` like `"2025-01-15 15:59:00"`.

```bash
curl "$B/historical-chart/5min?symbol=AAPL&from=2025-01-15&to=2025-01-15&apikey=$K"
# → [{ "date": "2025-01-15 15:55:00", "open": 237.67, "low": 237.6,
#       "high": 238.96, "close": 237.88, "volume": 2189943 }, ...]
```

Times are exchange local (US Eastern for US tickers, UTC-based for crypto/forex).
Crypto charts cover 24/7. Forex includes weekend gaps.

## Historical market cap — VERIFIED

`GET /historical-market-capitalization?symbol=<T>&from=<>&to=<>&limit=<n>`
(also reachable as `/historical-market-cap` per MCP, but `/historical-market-capitalization` is the working stable path).

```bash
curl "$B/historical-market-capitalization?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2026-05-01", "marketCap": 4189612486400 }, ...]
```

## Limits & gotchas

- No `from`/`to` → server picks a default window (usually ~5 years for EOD,
  the most recent trading day for intraday).
- Intraday history depth depends on timeframe — 1min is typically rolling 30
  days; 1hour reaches back ~5+ years.
- Index symbols MUST keep the leading `^` and may need URL-encoding (`%5E`)
  in some HTTP clients; `curl` handles it fine.
- Crypto pairs are concatenated with `USD` (e.g., `BTCUSD`), no slash.
