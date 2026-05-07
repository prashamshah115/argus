# FMP — Indexes, Crypto, Forex, Commodities, Market Hours

Base: `https://financialmodelingprep.com/stable`

These asset classes share the same `/quote`, `/historical-price-eod/*`, and
`/historical-chart/*` endpoints — only the symbol convention differs.

> Note: For backed-into-the-pipeline macro & commodity data (treasury yields,
> EIA petroleum, yfinance commodity futures with `commodities_ohlcv*` tables),
> prefer the `macro-domain` skill. Use FMP for ad-hoc lookups, real-time
> quotes, indexes, and assets not in the in-house pipeline.

## Indexes — VERIFIED

Symbol convention: leading `^`, all-caps.

| Symbol | Index |
|---|---|
| `^GSPC` | S&P 500 |
| `^IXIC` | NASDAQ Composite |
| `^DJI`  | Dow Jones Industrial Average |
| `^RUT`  | Russell 2000 |
| `^VIX`  | CBOE Volatility Index |
| `^FTSE` | FTSE 100 |
| `^N225` | Nikkei 225 |

```bash
curl "$B/quote?symbol=^GSPC&apikey=$K"
# → [{ "symbol": "^GSPC", "name": "S&P 500", "price": 7229.32,
#       "changePercentage": 0.28, "change": 20.31, "volume": 2466594000,
#       "dayLow": 7229.32, "dayHigh": 7272.52, "yearHigh": 7272.52,
#       "yearLow": 5578.64, "priceAvg50": 6814.55, ... }]

curl "$B/historical-price-eod/light?symbol=^GSPC&from=2025-01-01&to=2025-01-15&apikey=$K"
curl "$B/historical-chart/1hour?symbol=^GSPC&from=2025-01-15&to=2025-01-15&apikey=$K"
```

### Tier-gated index endpoints

- `/index-list` — every index FMP covers
- `/sp500-constituent` and `/historical-sp500-constituent`
- `/nasdaq-constituent` and `/historical-nasdaq-constituent`
- `/dowjones-constituent` and `/historical-dowjones-constituent`
- `/available-indexes`

## Cryptocurrency — VERIFIED

Symbol convention: `<TICKER>USD` concatenated, e.g. `BTCUSD`, `ETHUSD`,
`SOLUSD`, `DOGEUSD`.

```bash
curl "$B/quote?symbol=BTCUSD&apikey=$K"
# → [{ "symbol": "BTCUSD", "name": "Bitcoin USD", "price": 77956.02,
#       "changePercentage": 2.16, "change": 1649.47,
#       "volume": 38910898176, "yearHigh": 126198.07,
#       "yearLow": 60074.20, "marketCap": 1556983625491, ... }]

curl "$B/historical-price-eod/light?symbol=BTCUSD&from=2025-01-01&to=2025-01-15&apikey=$K"
curl "$B/historical-chart/1hour?symbol=BTCUSD&from=2025-01-15&to=2025-01-15&apikey=$K"
```

`/cryptocurrency-list` and `/crypto-list` are **TIER-GATED**.

## Forex — VERIFIED

Symbol convention: 6-letter pair `<BASE><QUOTE>`, e.g. `EURUSD`, `GBPUSD`,
`USDJPY`, `AUDUSD`.

```bash
curl "$B/quote?symbol=EURUSD&apikey=$K"
# → [{ "symbol": "EURUSD", "name": "EUR/USD", "price": 1.17212,
#       "changePercentage": -0.082, "change": -0.00096,
#       "volume": 141620, "yearHigh": 1.20831, "yearLow": 1.10654, ... }]

curl "$B/historical-price-eod/light?symbol=EURUSD&from=2025-01-01&to=2025-01-15&apikey=$K"
curl "$B/historical-chart/1hour?symbol=EURUSD&from=2025-01-15&to=2025-01-15&apikey=$K"
```

`/forex-list` is **TIER-GATED**.

## Commodities — VERIFIED

Symbol convention: futures contract code + `USD`, e.g.:

| Symbol | Commodity |
|---|---|
| `GCUSD` | Gold |
| `SIUSD` | Silver |
| `CLUSD` | Crude Oil (WTI) |
| `BZUSD` | Brent Crude |
| `NGUSD` | Natural Gas |
| `HGUSD` | Copper |
| `ZCUSD` | Corn |
| `ZWUSD` | Wheat |

```bash
curl "$B/quote?symbol=GCUSD&apikey=$K"
# → [{ "symbol": "GCUSD", "name": "Gold Futures", "price": 4625.6,
#       "changePercentage": -0.086, "change": -4,
#       "volume": 91619, "yearHigh": 5626.8, "yearLow": 3123.3, ... }]

curl "$B/historical-chart/1hour?symbol=GCUSD&from=2025-01-15&to=2025-01-15&apikey=$K"
```

`/commodity-list` and `/commodities-list` are **TIER-GATED**.

## Exchange market hours — VERIFIED (per exchange)

`GET /exchange-market-hours?exchange=<EX>`

```bash
curl "$B/exchange-market-hours?exchange=NASDAQ&apikey=$K"
# → [{ "exchange": "NASDAQ", "name": "NASDAQ",
#       "openingHour": "09:30 AM -04:00", "closingHour": "04:00 PM -04:00",
#       "timezone": "America/New_York", "isMarketOpen": false }]
```

Tier-gated: `/all-exchange-market-hours`, `/is-the-market-open-all`,
`/available-exchanges`, `/available-sectors`, `/available-industries`,
`/available-countries`.
