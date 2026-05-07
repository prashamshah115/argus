# FMP — ESG, COT Reports, Government Trading, Crowdfunding

Base: `https://financialmodelingprep.com/stable`

## ESG

### ESG disclosures — VERIFIED

`GET /esg-disclosures?symbol=<T>` — per-filing ESG scores extracted from
disclosures.

```bash
curl "$B/esg-disclosures?symbol=AAPL&apikey=$K"
# → [{ "date": "2026-03-28", "acceptedDate": "2026-04-30", "symbol": "AAPL",
#       "cik": "0000320193", "companyName": "Apple Inc.",
#       "formType": "8-K", "environmentalScore": 66.29,
#       "socialScore": 45.21, "governanceScore": ..., "ESGScore": ... }]
```

### ESG ratings — VERIFIED

`GET /esg-ratings?symbol=<T>` — per-fiscal-year ESG risk rating + industry rank.

```bash
curl "$B/esg-ratings?symbol=AAPL&apikey=$K"
# → [{ "symbol": "AAPL", "cik": "0000320193", "companyName": "Apple Inc.",
#       "industry": "CONSUMER ELECTRONICS",
#       "fiscalYear": 2001, "ESGRiskRating": "B", "industryRank": "4 out of 6" }, ...]
```

### ESG benchmark — VERIFIED

`GET /esg-benchmark?year=<YYYY>` — sector-level average ESG scores for the year.

```bash
curl "$B/esg-benchmark?year=2023&apikey=$K"
# → [{ "fiscalYear": 2023, "sector": "APPAREL RETAIL",
#       "environmentalScore": 61.36, "socialScore": 67.44,
#       "governanceScore": 68.1, "ESGScore": 65.63 }, ...]
```

## CFTC Commitments of Traders (COT)

### COT report — VERIFIED

`GET /commitment-of-traders-report?from=<>&to=<>` — weekly futures positioning
across all CFTC-tracked contracts.

```bash
curl "$B/commitment-of-traders-report?from=2025-01-01&to=2025-01-15&apikey=$K"
# → [{ "symbol": "ZW", "date": "2025-01-14 00:00:00",
#       "name": "Wheat (ZW)", "sector": "GRAINS",
#       "marketAndExchangeNames": "WHEAT-SRW - CHICAGO BOARD OF TRADE",
#       "cftcContractMarketCode": "001602", "cftcMarketCode": "CBT",
#       "noncommercialPositionsLong": ..., "noncommercialPositionsShort": ...,
#       "commercialPositionsLong": ..., "commercialPositionsShort": ..., ... }, ...]
```

### COT analysis — VERIFIED (often empty)

`GET /commitment-of-traders-report-analysis?from=<>&to=<>` — derived
sentiment / extremes / week-over-week change.

### Tier-gated

- `/commitment-of-traders-report-list` — list of tracked contracts
- `/cot-list`

## Government / congressional trading — VERIFIED (often empty)

| Endpoint | Description |
|---|---|
| `/senate-trading?symbol=<T>` | Senator trades in a given stock |
| `/senate-disclosure?name=<>` | Senator trades by name |
| `/senate-trading-rss?page=<>` | Latest senator trades feed |
| `/house-trading?symbol=<T>` | House Rep trades in a given stock |
| `/house-disclosure?name=<>` | House Rep trades by name |
| `/house-trading-rss?page=<>` | Latest House trades feed |
| `/house-disclosure-rss?page=<>` | House disclosure firehose |

These endpoints accept the request but frequently return `[]` on the current
key — this is a known coverage gap, not a tier issue.

## Crowdfunding & private fundraising

### Crowdfunding — VERIFIED (search) / TIER-GATED (latest)

`GET /crowdfunding-offerings-search?name=<text>` — Reg CF offerings by name.
`GET /crowdfunding-offerings?cik=<>` — by CIK.
`GET /crowdfunding-offerings-latest` — TIER-GATED.

### Fundraising (Reg D / S) — VERIFIED (search) / TIER-GATED (latest)

`GET /fundraising-search?name=<text>` — private placements by name.
`GET /fundraising?cik=<>` — by CIK.
`GET /fundraising-latest` — TIER-GATED.

```bash
curl "$B/fundraising-search?name=apple&apikey=$K"
# → [{ "cik": "0001134982", "name": "Apple iSports Group, Inc.",
#       "date": "2025-01-21 10:30:16" }, ...]
```

## When to use each

| Question | Endpoint |
|---|---|
| Is X stock improving its ESG profile? | `esg-disclosures?symbol=X` (sorted by `date`) |
| How does X stack up against sector ESG? | `esg-ratings?symbol=X` + `esg-benchmark?year=<>` |
| Are speculators net long crude? | `commitment-of-traders-report?from=&to=` filter `name="Crude Oil (CL)"` |
| Did Pelosi trade NVDA last quarter? | `house-disclosure?name=pelosi` (data coverage may be empty) |
| Who is raising capital with name "AI"? | `fundraising-search?name=AI` |
