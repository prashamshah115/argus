# FMP — SEC Filings

Base: `https://financialmodelingprep.com/stable`

> The `/sec-filings-search/*` endpoints **require** `from` and `to` (`YYYY-MM-DD`)
> plus `page` and `limit`. Without `from`/`to` you get
> `Query Error: Invalid or missing query parameter - from`.

## Filings by symbol — VERIFIED

`GET /sec-filings-search/symbol?symbol=<T>&from=<>&to=<>&page=<>&limit=<>`

```bash
curl "$B/sec-filings-search/symbol?symbol=AAPL&from=2024-01-01&to=2024-12-31&page=0&limit=3&apikey=$K"
```

```json
[{ "symbol": "AAPL", "cik": "0000320193",
   "filingDate": "2024-12-18 00:00:00",
   "acceptedDate": "2024-12-18 18:30:20",
   "formType": "4",
   "link": "https://www.sec.gov/Archives/edgar/data/320193/...",
   "finalLink": "..." }, ...]
```

## Filings by CIK — VERIFIED

`GET /sec-filings-search/cik?cik=<>&from=<>&to=<>&page=<>&limit=<>`

## Filings by form type — VERIFIED

`GET /sec-filings-search/form-type?formType=<>&from=<>&to=<>&page=<>&limit=<>`

```bash
curl "$B/sec-filings-search/form-type?formType=10-K&from=2024-01-01&to=2024-12-31&page=0&limit=10&apikey=$K"
```

Common form types:
- `10-K` — annual report
- `10-Q` — quarterly report
- `8-K` — material event
- `4` — insider transactions
- `13F-HR` — institutional holdings
- `SC 13D` / `SC 13G` — beneficial ownership
- `S-1` — IPO registration
- `DEF 14A` — proxy statement

## Filings by company name — VERIFIED

`GET /sec-filings-search/company-name?company=<text>` (returns `[]` for many
queries — does not require `from`/`to`).

## Pre-filtered convenience endpoints

`GET /sec-filings-financials?symbol=<T>` — recent filings flagged with
`hasFinancials=true` (10-K, 10-Q, 6-K). **VERIFIED** (note: filters by
hasFinancials, ignores `symbol` filter on this tier — returns mixed feed).

`GET /sec-filings-8k?symbol=<T>` — recent 8-K filings (same caveat about
mixed feed at this tier).

## Company SEC profile lookup — VERIFIED

`GET /sec-filings-company-search/symbol?symbol=<T>` — registrant identity from EDGAR.

`GET /sec-filings-company-search/cik?cik=<>` — same, by CIK.

`GET /sec-filings-company-search/name?company=<text>` — fuzzy company name search.

```bash
curl "$B/sec-filings-company-search/symbol?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "name": "APPLE INC.", "cik": "0000320193",
#       "sicCode": "3571", "industryTitle": "ELECTRONIC COMPUTERS",
#       "businessAddress": "ONE APPLE PARK WAY, CUPERTINO CA 95014",
#       "phoneNumber": "(408) 996-1010" }]
```

## SEC profile (richer) — VERIFIED

`GET /sec-profile?symbol=<T>` — adds SIC group, ISIN, fiscal year end,
state of incorporation.

```bash
curl "$B/sec-profile?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "cik": "0000320193",
#       "registrantName": "Apple Inc.",
#       "sicCode": "3571", "sicDescription": "Electronic Computers",
#       "sicGroup": "Consumer Electronics",
#       "isin": "US0378331005",
#       "businessAddress": "ONE APPLE PARK WAY,CUPERTINO CA 95014,...", ... }]
```

## Industry classification — VERIFIED

`GET /industry-classification-search?symbol=<T>` — by symbol.
`GET /industry-classification-search?cik=<>` — by CIK.

```bash
curl "$B/industry-classification-search?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "name": "APPLE INC.", "cik": "0000320193",
#       "sicCode": "3571", "industryTitle": "ELECTRONIC COMPUTERS", ... }]
```

## Financial reports (10-K JSON / XLSX) — partially gated

`GET /financial-reports-dates?symbol=<T>` — list available report periods.

```bash
curl "$B/financial-reports-dates?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "fiscalYear": 2026, "period": "Q2",
#       "linkJson": ".../financial-reports-json?symbol=AAPL&year=2026&period=Q2&apikey=YOUR_API_KEY",
#       "linkXlsx": ".../financial-reports-xlsx?..." }, ...]
```

The MCP tool surfaces `financial-reports-form-10-k-json` and
`financial-reports-form-10-k-xlsx` for the underlying full statement download.

## Tier-gated SEC endpoints

- `/standard-industrial-classification-list` — full SIC code dictionary
- `/industry-classification-list` — FMP's industry hierarchy
- `/all-industries-classification` and `/all-sectors-classification` — bulk lists

Use `/sec-filings-company-search/*` and `/industry-classification-search` per
symbol instead.
