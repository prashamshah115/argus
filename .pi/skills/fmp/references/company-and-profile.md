# FMP — Company Profile & Corporate Info

Base: `https://financialmodelingprep.com/stable`

## Company profile — VERIFIED

`GET /profile?symbol=<TICKER>`

Single comprehensive snapshot — price, market cap, beta, dividend, sector,
industry, description, executives, address, IPO date.

```bash
curl "$B/profile?symbol=AAPL&apikey=$K"
```

```json
[{ "symbol": "AAPL", "price": 280.14, "marketCap": 4112774559600,
   "beta": 1.0646569, "lastDividend": 1.04, "range": "193.25-288.62",
   "change": 8.79, "changePercentage": 3.23936, "volume": 76013740,
   "averageVolume": 45077117, "companyName": "Apple Inc.",
   "currency": "USD", "cik": "0000320193", "isin": "US0378331005",
   "cusip": "037833100", "exchangeFullName": "NASDAQ Global Select",
   "exchange": "NASDAQ", "industry": "Consumer Electronics",
   "website": "https://www.apple.com", "description": "..." }]
```

## Profile by CIK — VERIFIED

`GET /profile-cik?cik=<cik>` — same shape as `/profile`.

```bash
curl "$B/profile-cik?cik=320193&apikey=$K"
```

## Stock peers — VERIFIED

`GET /stock-peers?symbol=<TICKER>` — comparable companies (same sector / size).

```bash
curl "$B/stock-peers?symbol=AAPL&apikey=$K"
# → [{ "symbol": "GOOGL", "companyName": "Alphabet Inc.", "price": 385.69, "mktCap": 4665911089857 }, ...]
```

## Company notes — VERIFIED

`GET /company-notes?symbol=<TICKER>` — outstanding bonds and notes filed under the issuer.

```bash
curl "$B/company-notes?symbol=AAPL&apikey=$K"
# → [{ "cik": "0000320193", "symbol": "AAPL", "title": "1.625% Notes due 2026", "exchange": "NASDAQ" }, ...]
```

## Employee count — VERIFIED

`GET /employee-count?symbol=<TICKER>` — most recent employee count from latest filing.

`GET /historical-employee-count?symbol=<TICKER>&limit=<n>` — full history.

```bash
curl "$B/employee-count?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "periodOfReport": "2025-09-27", "formType": "10-K",
#       "filingDate": "2025-10-31", "employeeCount": 166000, "source": "..." }]
```

## Market cap — VERIFIED

`GET /market-capitalization?symbol=<TICKER>` — current snapshot.

`GET /historical-market-capitalization?symbol=<TICKER>&limit=<n>&from=<date>&to=<date>` — daily history.

```bash
curl "$B/market-capitalization?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2026-05-01", "marketCap": 4112774559600 }]
```

## Shares float — VERIFIED

`GET /shares-float?symbol=<TICKER>` — current float, outstanding, free-float %.

`GET /historical-shares-float?symbol=<TICKER>` — historical (often empty for newer keys).

```bash
curl "$B/shares-float?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "date": "2026-05-01 19:32:30",
#       "freeFloat": 99.87, "floatShares": 14663365231,
#       "outstandingShares": 14681140000, "source": "https://www.sec.gov/..." }]
```

## Mergers & acquisitions

### Search — VERIFIED

`GET /mergers-acquisitions-search?name=<text>` — search by acquirer or target name.

```bash
curl "$B/mergers-acquisitions-search?name=apple&apikey=$K"
# → [{ "symbol": "PEGY", "companyName": "Pineapple Energy Inc.",
#       "targetedCompanyName": "Communications Systems, Inc.",
#       "transactionDate": "2021-11-12", ... }]
```

### Latest — TIER-GATED

`GET /mergers-acquisitions-latest` — feed of newest M&A filings (premium).

## Executive compensation

### By symbol — VERIFIED (returns `[]` for AAPL on current key)

`GET /executive-compensation?symbol=<TICKER>` — annual exec pay from DEF 14A.

`GET /governance-executive-compensation?symbol=<TICKER>` — VERIFIED rich version (per-officer, salary, bonus, stock awards).

```bash
curl "$B/governance-executive-compensation?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "filingDate": "2026-01-08",
#       "nameAndPosition": "Tim Cook Chief Executive Officer",
#       "year": 2025, "salary": 3000000, "bonus": 0, "stockAward": 5753... }]
```

### Industry benchmark — VERIFIED

`GET /executive-compensation-benchmark?year=<YYYY>` — average compensation per SIC industry.

```bash
curl "$B/executive-compensation-benchmark?year=2023&apikey=$K"
# → [{ "industryTitle": "ACCIDENT & HEALTH INSURANCE", "year": 2023,
#       "averageCompensation": 777005.53 }, ...]
```
