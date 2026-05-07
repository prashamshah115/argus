# FMP — Technical Indicators

Base: `https://financialmodelingprep.com/stable`

All technical indicator endpoints share one shape:

```
GET /technical-indicators/<indicator>?symbol=<T>
                                     &periodLength=<N>
                                     &timeframe=<1min|5min|15min|30min|1hour|4hour|1day>
                                     &from=<YYYY-MM-DD>
                                     &to=<YYYY-MM-DD>
```

The response is OHLCV bars with the indicator value joined per row.

## Verified indicators

| Indicator | Path segment | Typical period |
|---|---|---|
| Simple Moving Average | `sma` | 10, 20, 50, 200 |
| Exponential Moving Average | `ema` | 9, 12, 26 |
| Weighted Moving Average | `wma` | 10 |
| Double EMA | `dema` | 10 |
| Triple EMA | `tema` | 10 |
| RSI | `rsi` | 14 |
| Standard Deviation | `standarddeviation` | 10, 20 |
| Williams %R | `williams` | 14 |
| ADX (trend strength) | `adx` | 14 |

```bash
curl "$B/technical-indicators/sma?symbol=AAPL&periodLength=20&timeframe=1day&from=2025-01-01&to=2025-01-31&apikey=$K"
```

```json
[{ "date": "2025-01-31 00:00:00", "open": 247.19, "high": 247.19,
   "low": 233.44, "close": 236, "volume": 101075128,
   "sma": 230.396 }, ...]
```

The indicator is always returned in a field named after its path segment
(e.g. `sma`, `ema`, `rsi`, `standardDeviation`, `williams`, `adx`).

## Patterns

```python
# RSI oversold scan: which of my watchlist crossed below 30 in the last week?
import datetime as dt
end   = dt.date.today()
start = end - dt.timedelta(days=10)

oversold = []
for sym in ["AAPL", "MSFT", "GOOGL", "META", "NVDA", "TSLA", "AMZN"]:
    bars = get("technical-indicators/rsi",
               symbol=sym, periodLength=14, timeframe="1day",
               **{"from": str(start), "to": str(end)})
    if any(b["rsi"] < 30 for b in bars):
        oversold.append(sym)
```

```python
# 50/200 day SMA crossover (golden cross / death cross detection)
sma50  = get("technical-indicators/sma", symbol="AAPL",
             periodLength=50, timeframe="1day",
             **{"from": "2025-01-01", "to": "2025-12-31"})
sma200 = get("technical-indicators/sma", symbol="AAPL",
             periodLength=200, timeframe="1day",
             **{"from": "2025-01-01", "to": "2025-12-31"})
# join on date, flag rows where sma50 crosses sma200
```

## Notes

- For higher resolution (e.g., RSI on 5-minute bars), set `timeframe=5min` —
  intraday history depth follows the same limits as `/historical-chart/*`.
- For more exotic indicators (MACD, Bollinger Bands, ATR, OBV) the FMP MCP
  `mcp__fmp__technicalIndicators` tool may expose a wider enum than the
  publicly documented REST set — check its `endpoint` enum at runtime.
- The `from`/`to` window is the rendered window. The internal `periodLength`
  warm-up uses bars before `from` to compute initial values, so values near
  `from` are fully formed (no NaN warm-up rows).
