# FMP — Economics, Treasury, Sector & Industry Performance

Base: `https://financialmodelingprep.com/stable`

## Treasury rates — VERIFIED

`GET /treasury-rates?from=<>&to=<>` — daily yield curve (1m / 2m / 3m / 6m,
1y / 2y / 3y / 5y / 7y / 10y / 20y / 30y).

```bash
curl "$B/treasury-rates?from=2025-01-01&to=2025-01-15&apikey=$K"
```

```json
[{ "date": "2025-01-15",
   "month1": 4.4, "month2": 4.34, "month3": 4.35, "month6": 4.26,
   "year1": 4.19, "year2": 4.27, "year3": 4.34, "year5": 4.45,
   "year7": 4.55, "year10": 4.66, "year20": 4.95, "year30": 4.88 }, ...]
```

## Economic indicators — VERIFIED

`GET /economic-indicators?name=<INDICATOR>&from=<>&to=<>`

```bash
curl "$B/economic-indicators?name=GDP&from=2024-01-01&to=2025-01-01&apikey=$K"
# → [{ "name": "GDP", "date": "2025-01-01", "value": 30042.113 }, ...]
```

Common `name` values:
- `GDP`, `realGDP`, `nominalPotentialGDP`, `realGDPPerCapita`
- `CPI`, `inflationRate`, `inflation`
- `unemploymentRate`, `nonfarmPayrolls`, `initialClaims`
- `federalFunds`, `15YearFixedRateMortgageAverage`, `30YearFixedRateMortgageAverage`
- `consumerSentiment`, `retailSales`, `industrialProductionTotalIndex`
- `durableGoods`, `housingStarts`, `existingHomeSales`, `newHomeSales`
- `totalVehicleSales`

If `name` is wrong, the endpoint returns `[]`.

## Economic calendar — VERIFIED

`GET /economic-calendar?from=<>&to=<>` — every macro release in the window
(country-tagged, with previous / estimate / actual / impact).

```bash
curl "$B/economic-calendar?from=2025-01-01&to=2025-01-15&apikey=$K"
# → [{ "date": "2025-01-15 23:50:00", "country": "JP",
#       "event": "Producer Price Index YoY (Dec)", "currency": "JPY",
#       "previous": 3.8, "estimate": 3.8, "actual": 3.8,
#       "change": 0, "impact": "Low",
#       "changePercentage": 0, "unit": "%" }, ...]
```

`impact` is one of `Low`, `Medium`, `High`, `None`.

## Sector / industry performance & PE

### Historical sector performance — VERIFIED

`GET /historical-sector-performance?sector=<S>&from=<>&to=<>`

```bash
curl "$B/historical-sector-performance?sector=Technology&from=2025-01-01&to=2025-01-15&apikey=$K"
# → [{ "date": "2025-01-15", "sector": "Technology",
#       "exchange": "NASDAQ", "averageChange": 3.88 }, ...]
```

### Historical sector PE — VERIFIED

`GET /historical-sector-pe?sector=<S>&from=<>&to=<>`

```bash
curl "$B/historical-sector-pe?sector=Technology&from=2025-01-01&to=2025-01-15&apikey=$K"
# → [{ "date": "2025-01-15", "sector": "Technology",
#       "exchange": "NASDAQ", "pe": 32.79 }, ...]
```

### Historical industry performance / PE — VERIFIED (returns `[]` on this key)

- `/historical-industry-performance?industry=<I>&from=<>&to=<>`
- `/historical-industry-pe?industry=<I>&from=<>&to=<>`

### Sector / industry snapshots — TIER-GATED (premium for historical date)

These require premium to pass `date=<historical>`:

- `/sector-performance-snapshot?date=<>`
- `/industry-performance-snapshot?date=<>`
- `/sector-pe-snapshot?date=<>`
- `/industry-pe-snapshot?date=<>`

Note: omitting `date` may return today-only data or also be premium-gated; test
per call.

## Other tier-gated endpoints

- `/market-risk-premium` — equity risk premium per country
- `/biggest-gainers`, `/biggest-losers`, `/most-actives` — daily movers leaderboard

## Sector / industry valid values

Sectors typically: `Basic Materials`, `Communication Services`,
`Consumer Cyclical`, `Consumer Defensive`, `Energy`, `Financial Services`,
`Healthcare`, `Industrials`, `Real Estate`, `Technology`, `Utilities`.

Industries follow Yahoo / GICS conventions ("Software—Application",
"Semiconductors", "Banks—Diversified", etc.).

## Patterns

```python
# Yield curve inversion check
yc = get("treasury-rates", **{"from": "2024-01-01", "to": "2026-05-01"})
inverted = [r["date"] for r in yc if r["year2"] - r["year10"] > 0]
```

```python
# Trailing 30d sector momentum
sectors = ["Technology", "Healthcare", "Energy", "Financial Services"]
end = "2025-01-31"
start = "2025-01-01"
mo = {}
for s in sectors:
    bars = get("historical-sector-performance", sector=s,
               **{"from": start, "to": end})
    mo[s] = sum(b["averageChange"] for b in bars)
```
