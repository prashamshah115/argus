# FMP — Search & Screener

Base: `https://financialmodelingprep.com/stable`

## Symbol search — VERIFIED

`GET /search-symbol?query=<text>&limit=<n>&exchange=<EX>`

Partial-match on ticker. Returns matches across all exchanges.

```bash
curl "$B/search-symbol?query=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "name": "Apple Inc.", "currency": "USD",
   "exchangeFullName": "NASDAQ Global Select", "exchange": "NASDAQ" }]
```

## Name search — VERIFIED

`GET /search-name?query=<text>&limit=<n>&exchange=<EX>`

Partial-match on company name.

```bash
curl "$B/search-name?query=Apple&apikey=$K"
```

## CIK search — VERIFIED

`GET /search-cik?cik=<padded-or-unpadded>`

```bash
curl "$B/search-cik?cik=320193&apikey=$K"
# → [{ "symbol": "AAPL", "companyName": "Apple Inc.", "cik": "0000320193", ... }]
```

## CUSIP search — VERIFIED

`GET /search-cusip?cusip=<9-char>`

```bash
curl "$B/search-cusip?cusip=037833100&apikey=$K"
```

## ISIN search — VERIFIED

`GET /search-isin?isin=<12-char>`

```bash
curl "$B/search-isin?isin=US0378331005&apikey=$K"
```

## Company screener — VERIFIED

`GET /company-screener?<filters>&limit=<n>`

| Param | Type | Notes |
|---|---|---|
| `marketCapMoreThan` / `marketCapLowerThan` | number | USD |
| `priceMoreThan` / `priceLowerThan` | number | |
| `betaMoreThan` / `betaLowerThan` | number | |
| `volumeMoreThan` / `volumeLowerThan` | number | average daily |
| `dividendMoreThan` / `dividendLowerThan` | number | annual $ |
| `sector` | string | "Technology", "Energy", "Financial Services", etc. |
| `industry` | string | e.g. "Semiconductors" |
| `country` | string | "US", "CN", … |
| `exchange` | string | "NASDAQ", "NYSE", "AMEX", "EURONEXT", … |
| `isEtf` | bool | |
| `isFund` | bool | |
| `isActivelyTrading` | bool | |
| `limit` | int | |

```bash
curl "$B/company-screener?marketCapMoreThan=10000000000&sector=Technology&exchange=NASDAQ&isEtf=false&limit=10&apikey=$K"
```

```json
[{ "symbol": "NVDA", "companyName": "NVIDIA Corporation",
   "marketCap": 4823327028927, "sector": "Technology",
   "industry": "Semiconductors", "beta": 2.335, "price": 198.45,
   "lastAnnualDividend": 0.04, "volume": 127371188,
   "exchange": "NASDAQ Global Select", ... }]
```

## Listing endpoints — TIER-GATED

These return `Invalid API KEY` on the current key (premium-only):

- `/stock-list` — every traded ticker
- `/financial-statement-symbol-list` — symbols with statements available
- `/cik-list` — every SEC CIK
- `/symbol-change` — recent ticker changes
- `/delisted-companies`

Use `search-symbol` / `search-name` / `company-screener` instead for filtered slices.
