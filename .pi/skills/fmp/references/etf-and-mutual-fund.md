# FMP — ETFs & Mutual Funds

Base: `https://financialmodelingprep.com/stable`

## ETF info — VERIFIED

`GET /etf/info?symbol=<ETF>` — name, issuer, AUM, expense ratio, prospectus.

```bash
curl "$B/etf/info?symbol=SPY&apikey=$K"
# → [{ "symbol": "SPY",
#       "name": "State Street SPDR S&P 500 ETF Trust",
#       "description": "...", "isin": "...", "cusip": "...",
#       "domicile": "US", "expenseRatio": ..., "assetsUnderManagement": ...,
#       "avgVolume": ..., "inceptionDate": ..., ... }]
```

## ETF holdings — VERIFIED

`GET /etf/holdings?symbol=<ETF>` — every holding with shares, weight, market value.

```bash
curl "$B/etf/holdings?symbol=SPY&apikey=$K"
# → [{ "symbol": "SPY", "asset": "NVDA", "name": "NVIDIA CORP",
#       "isin": "US67066G1040", "securityCusip": "67066G104",
#       "sharesNumber": 289114998, "weightPercentage": 8.316,
#       "marketValue": 60562523793,
#       "updatedAt": "2026-05-01 12:05:01" }, ...]
```

## ETF sector weightings — VERIFIED

`GET /etf/sector-weightings?symbol=<ETF>`

```bash
curl "$B/etf/sector-weightings?symbol=SPY&apikey=$K"
# → [{ "symbol": "SPY", "sector": "Communication Services",
#       "weightPercentage": 10.48 }, ...]
```

## ETF country weightings — VERIFIED

`GET /etf/country-weightings?symbol=<ETF>`

```bash
curl "$B/etf/country-weightings?symbol=SPY&apikey=$K"
# → [{ "country": "United States", "weightPercentage": "97.38%" },
#    { "country": "Ireland", "weightPercentage": "1.37%" }, ...]
```

## ETF asset exposure — VERIFIED

`GET /etf/asset-exposure?symbol=<UNDERLYING>` — every ETF that holds a given stock.

```bash
curl "$B/etf/asset-exposure?symbol=AAPL&apikey=$K"
# → [{ "symbol": "ZPDT.DE", "asset": "AAPL",
#       "sharesNumber": 985711,
#       "weightPercentage": 17.63, "marketValue": 226975620.94 }, ...]
```

Useful for "who owns AAPL via ETFs" / passive flow analysis.

## ETF holders feed — VERIFIED (often empty for non-mega-cap on this tier)

`GET /etf/holder?symbol=<UNDERLYING>` — list of ETFs holding the stock.

## Mutual funds

| Endpoint | Status |
|---|---|
| `/mutual-fund/info?symbol=<FUND>` | VERIFIED, often empty on this tier |
| `/mutual-fund/holdings?symbol=<FUND>` | VERIFIED, often empty |
| `/mutual-fund/holder?symbol=<UNDERLYING>` | VERIFIED, often empty |

For mutual fund coverage, prefer the per-fund call with the proper share class
(VFIAX, FXAIX, SWPPX, etc.). Many smaller funds are not in the dataset.

## Patterns

```python
# Find every ETF that holds NVDA with a >5% weight
exposures = get("etf/asset-exposure", symbol="NVDA")
heavy = [e for e in exposures if e["weightPercentage"] > 5]
heavy.sort(key=lambda e: e["weightPercentage"], reverse=True)
```

```python
# Compute the implied sector tilt of a custom ETF basket
basket = {"SPY": 0.5, "QQQ": 0.3, "IWM": 0.2}
agg = {}
for etf, w in basket.items():
    for sw in get("etf/sector-weightings", symbol=etf):
        agg[sw["sector"]] = agg.get(sw["sector"], 0) + w * sw["weightPercentage"]
```
