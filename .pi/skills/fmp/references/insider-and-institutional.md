# FMP — Insider Trading & Institutional Ownership (13F)

Base: `https://financialmodelingprep.com/stable`

## Insider trading — VERIFIED (per symbol)

`GET /insider-trading/search?symbol=<T>&page=<>&limit=<>` — Form 4 transactions.

```bash
curl "$B/insider-trading/search?symbol=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "filingDate": "2026-04-27",
   "transactionDate": "2026-04-23",
   "reportingCik": "0002050912", "companyCik": "0000320193",
   "transactionType": "S-Sale",
   "securitiesOwned": 13366,
   "reportingName": "Parekh Kevan",
   "typeOfOwner": "officer: Senior Vice President...",
   "acquisitionOrDisposition": "D",
   "securitiesTransacted": 5000,
   "price": 250.12, "securityName": "Common Stock",
   "url": "https://www.sec.gov/..." }]
```

`acquisitionOrDisposition`: `A` = acquired, `D` = disposed. `transactionType`
codes: `P-Purchase`, `S-Sale`, `M-Exempt` (option exercise), `G-Gift`,
`A-Award`, `F-Tax`, etc.

## Insider trading — by reporting person — VERIFIED (often empty)

`GET /insider-trading/reporting-name?name=<text>` — search insiders by name
across all companies (returns `[]` for many queries on the current key).

## Aggregate insider statistics — VERIFIED (often empty)

`GET /insider-trading-statistics?symbol=<T>` — quarterly buy/sell counts.

## Beneficial ownership (13D / 13G) — VERIFIED

`GET /acquisition-of-beneficial-ownership?symbol=<T>` — 5%+ holder filings.

```bash
curl "$B/acquisition-of-beneficial-ownership?symbol=AAPL&apikey=$K"
# → [{ "cik": "0000320193", "symbol": "AAPL", "filingDate": "2024-02-14",
#       "cusip": "037833100",
#       "nameOfReportingPerson": "Redwood Fire & Casualty Insurance Company",
#       "citizenshipOrPlaceOfOrganization": "State of Nebraska",
#       "soleVotingPower": ..., ... }]
```

## Tier-gated insider endpoints

- `/insider-trading/latest` — global Form 4 firehose
- `/insider-trading/transaction-type` — list of all codes

## Institutional ownership (13F)

### Holder performance summary — VERIFIED

`GET /institutional-ownership/holder-performance-summary?cik=<INVESTOR_CIK>` —
multi-quarter portfolio summary for a given institutional investor.

```bash
curl "$B/institutional-ownership/holder-performance-summary?cik=0001067983&apikey=$K"
# (Berkshire Hathaway)
# → [{ "date": "2025-12-31", "cik": "0001067983",
#       "investorName": "BERKSHIRE HATHAWAY INC",
#       "portfolioSize": 42, "securitiesAdded": 4, "securitiesRemoved": 3,
#       "marketValue": 274160086701, "previousMarketValue": 267334501955,
#       "changeInMarketValue": 6825584746, ... }, ...]
```

### Holder industry breakdown — VERIFIED

`GET /institutional-ownership/holder-industry-breakdown?cik=<INVESTOR_CIK>&year=<YYYY>&quarter=<1-4>`

```bash
curl "$B/institutional-ownership/holder-industry-breakdown?cik=0001067983&year=2024&quarter=4&apikey=$K"
# → [{ "date": "2024-12-31", "cik": "0001067983",
#       "investorName": "BERKSHIRE HATHAWAY INC",
#       "industryTitle": "ELECTRONIC COMPUTERS",
#       "weight": 28.1186, "lastWeight": 26.2408, "changeInWeight": 1.8778,
#       "performance": 5225999999, ... }, ...]
```

### Symbol-level positions summary — VERIFIED

`GET /institutional-ownership/symbol-positions-summary?symbol=<T>&year=<YYYY>&quarter=<Q>` —
how many institutional holders own this stock and aggregate position changes.

```bash
curl "$B/institutional-ownership/symbol-positions-summary?symbol=AAPL&year=2024&quarter=4&apikey=$K"
# → [{ "symbol": "AAPL", "cik": "0000320193", "date": "2024-12-31",
#       "investorsHolding": 5910, "lastInvestorsHolding": 5331,
#       "investorsHoldingChange": 579,
#       "numberOf13Fshares": 9435109999,
#       "numberOf13FsharesChange": 125783152, ... }]
```

### Industry summary — VERIFIED

`GET /institutional-ownership/industry-summary?year=<YYYY>&quarter=<Q>` — total 13F
holdings by SIC industry (sector flow analysis).

### Per-symbol holder analytics — VERIFIED

`GET /institutional-ownership/extract-analytics/holder?symbol=<T>&year=<>&quarter=<>` —
list of every institutional holder of a given stock with shares + value.

```bash
curl "$B/institutional-ownership/extract-analytics/holder?symbol=AAPL&year=2024&quarter=4&apikey=$K"
# → [{ "date": "2024-12-31", "cik": "0000102909",
#       "filingDate": "2025-02-11",
#       "investorName": "VANGUARD GROUP INC", "symbol": "AAPL",
#       "securityName": "APPLE INC", "typeOfSecurity": "COM",
#       "securityCusip": "037833100", "sharesType": "SH",
#       "putCallShare": "Share", ... }, ...]
```

### Investor 13F extract — VERIFIED (requires symbol+cik)

`GET /institutional-ownership/extract?symbol=<T>&cik=<INVESTOR_CIK>&year=<>&quarter=<>` —
combined view of a given investor's positions filtered to a holding (note: the
`symbol` param is **required** but doesn't appear to scope results).

### Tier-gated institutional endpoints

- `/institutional-ownership/latest` — newest 13F filings firehose
- `/institutional-ownership/list` — index of all 13F filers

### Form 13F raw — VERIFIED (often empty / requires premium)

- `/form-13f?cik=<>&date=<>` — raw 13F submission
- `/form-13f-extract?cik=<>&year=<>&quarter=<>` — parsed positions
- `/form-13f-financial-summary?cik=<>&year=<>&quarter=<>` — top-line
- `/form-13f-asset-allocation?date=<>` — cross-fund allocation

## Patterns

```python
# Track which institutions are accumulating AAPL each quarter
holders = get("institutional-ownership/extract-analytics/holder",
              symbol="AAPL", year=2024, quarter=4)
holders.sort(key=lambda h: h.get("changeInSharesNumber", 0), reverse=True)
top_buyers = holders[:10]
```
