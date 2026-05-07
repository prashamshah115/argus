---
name: fmp
description: >
  Financial Modeling Prep (FMP) API — comprehensive financial data covering company
  profiles, financial statements, ratios/valuation, real-time + historical quotes,
  intraday charts, news, calendars, analyst estimates/ratings, insider + institutional
  ownership, SEC filings, ETFs/mutual funds, indexes, crypto/forex/commodities,
  technical indicators, economic data, ESG, and COT reports. Two access modes:
  (1) the FMP MCP server already wired into Claude Code as `fmp`, and (2) direct
  REST calls to `https://financialmodelingprep.com/stable/<endpoint>?apikey=...`.
  Use when the user asks for any equity, fund, macro, or alt-data lookup.
triggers:
  - fmp
  - financial modeling prep
  - financial statements
  - income statement
  - balance sheet
  - cash flow
  - financial ratios
  - DCF
  - analyst estimates
  - price targets
  - insider trading
  - 13F
  - institutional ownership
  - SEC filings
  - earnings calendar
  - dividends calendar
  - treasury rates
  - economic indicators
  - technical indicators
  - ETF holdings
  - sector performance
stack:
  - rest
  - mcp
depends_on: []
---

# Financial Modeling Prep (FMP) Skill

A complete reference for the FMP financial data API. The API is hosted at
`https://financialmodelingprep.com/stable/` and an MCP server is also available.

> **Verification status.** Every endpoint listed in this skill set was probed live
> against the API on 2026-05-01 with key `wUT1F38Ui8cte1NTbhqWim6rML8jy8de`. Each
> reference doc marks endpoints as **VERIFIED** (returns data) or **TIER-GATED**
> (returns the misleading `Invalid API KEY` error, which actually means the
> endpoint requires a paid subscription).

## Two Access Modes

### 1. MCP server (preferred for chat-driven research)

Already configured in Claude Code:

```
fmp: https://financialmodelingprep.com/mcp?apikey=<KEY> (HTTP) - ✓ Connected
```

To re-add or rotate the key:

```bash
claude mcp remove fmp
claude mcp add --transport http fmp 'https://financialmodelingprep.com/mcp?apikey=<KEY>'
```

Tools surface after a Claude Code restart with the prefix `mcp__fmp__*`. List them
with `ToolSearch query="fmp"` once the session reloads.

### 2. Direct REST (preferred for backend code, scripts, agent sandboxes)

```bash
K=$FMP_API_KEY                              # NEVER hardcode — use env var
B=https://financialmodelingprep.com/stable

curl -s "$B/profile?symbol=AAPL&apikey=$K"
```

All endpoints follow this pattern:

```
GET https://financialmodelingprep.com/stable/<endpoint>?<params>&apikey=<KEY>
```

Responses are always JSON arrays (even single-row results) or `{ "Error Message": "..." }`.

## Critical Gotchas

1. **`Invalid API KEY` is misleading.** The same key works for hundreds of endpoints
   but fails on certain bulk/list/calendar endpoints. The actual cause is **tier
   restriction**, not auth. Examples: `stock-list`, `dividends-calendar`,
   `earnings-calendar`, `ipos-calendar`, `biggest-gainers`, `biggest-losers`,
   `most-actives`, `sp500-constituent`, `cryptocurrency-list`, `index-list`,
   `available-exchanges`, all `*-latest` aggregator endpoints, `market-risk-premium`.
2. **`Premium Query Parameter`** appears for historical date snapshots on
   `sector-performance-snapshot`, `industry-performance-snapshot`,
   `sector-pe-snapshot`, `industry-pe-snapshot` — premium is required to pass
   `date` for past days.
3. **Dates are `YYYY-MM-DD`.** Most historical endpoints accept `from` and `to`.
4. **`limit`** caps row counts. Default varies by endpoint; pass it explicitly for
   reproducibility.
5. **CIK formatting.** Include leading zeros — Apple is `0000320193`, not `320193`.
   Both work for `search-cik`, but `institutional-ownership/extract` requires the
   padded form.
6. **Symbol conventions.**
   - US stocks: `AAPL`, `MSFT`
   - Indexes: `^GSPC` (S&P 500), `^IXIC` (NASDAQ Composite), `^DJI` (Dow)
   - Crypto: `BTCUSD`, `ETHUSD` (no slash, no dash)
   - Forex: `EURUSD`, `GBPUSD`
   - Commodity futures: `GCUSD` (gold), `CLUSD` (crude), `SIUSD` (silver)
7. **Never log the API key.** Source it from `FMP_API_KEY` env var.

## MCP Grouped Tools

The FMP MCP server bundles all REST endpoints into 28 category tools. Each
takes a required `endpoint` (string enum) plus the relevant params:

| MCP tool | Underlying category |
|---|---|
| `mcp__fmp__search` | Symbol/name/CIK/CUSIP/ISIN search, screener |
| `mcp__fmp__directory` | Symbol lists, exchange/sector/industry directories |
| `mcp__fmp__company` | profile, peers, executives, employees, market cap, float, M&A |
| `mcp__fmp__statements` | income/balance/cashflow (annual, quarter, TTM, as-reported), key-metrics, ratios, growth, scores, owner-earnings, EV, revenue segments |
| `mcp__fmp__discountedCashFlow` | DCF, levered DCF, historical DCF |
| `mcp__fmp__quote` | quote, batch-quote, aftermarket, price-change |
| `mcp__fmp__chart` | historical-price-eod (light/full/dividend-adjusted), intraday `historical-chart/<tf>` |
| `mcp__fmp__news` | stock news, press releases, crypto/forex news, FMP articles |
| `mcp__fmp__calendar` | earnings, dividends, splits, IPOs (per-symbol works; market-wide tier-gated) |
| `mcp__fmp__analyst` | estimates, price targets, ratings, grades |
| `mcp__fmp__earningsTranscript` | call transcripts + dates |
| `mcp__fmp__insiderTrades` | Form 4 search, beneficial ownership |
| `mcp__fmp__form13F` | institutional ownership, holder analytics, 13F extracts |
| `mcp__fmp__senate` | senate + house trading disclosures |
| `mcp__fmp__secFilings` | filing search, 8-K, financials, SIC profile |
| `mcp__fmp__etfAndMutualFunds` | ETF info/holdings/weightings/exposure, mutual fund |
| `mcp__fmp__indexes` | quote/history for `^GSPC` etc. + (tier-gated) constituents |
| `mcp__fmp__crypto` | crypto quotes/history |
| `mcp__fmp__forex` | forex quotes/history |
| `mcp__fmp__commodity` | commodity futures quotes/history |
| `mcp__fmp__technicalIndicators` | SMA/EMA/WMA/DEMA/TEMA/RSI/ADX/Williams/STDEV |
| `mcp__fmp__economics` | treasury rates, indicators, economic calendar |
| `mcp__fmp__marketHours` | exchange hours, is-market-open |
| `mcp__fmp__marketPerformance` | sector/industry performance + PE (historical works on this tier; snapshots premium) |
| `mcp__fmp__ESG` | ESG ratings, disclosures, benchmark |
| `mcp__fmp__commitmentOfTraders` | weekly CFTC COT report |
| `mcp__fmp__Fundraisers` | crowdfunding, fundraising (Reg CF / Reg D) |

**Calling pattern from chat:**

```
mcp__fmp__statements(endpoint="income-statement", symbol="AAPL", period="quarter", limit=4)
mcp__fmp__chart(endpoint="historical-price-eod-full", symbol="AAPL",
                from="2025-01-01", to="2025-01-31")
mcp__fmp__technicalIndicators(endpoint="rsi", symbol="AAPL",
                              periodLength=14, timeframe="1day",
                              from="2025-01-01", to="2025-01-31")
```

Use the MCP tools when the agent is interactively answering chat questions —
they auto-format params and avoid leaking the API key in URL strings. Use the
direct REST pattern when writing scripts or pipeline code (faster, cacheable,
typed at the call site).

## Endpoint Categories

| Reference doc | Covers |
|---|---|
| [search-and-screener.md](references/search-and-screener.md) | Symbol/name/CIK/CUSIP/ISIN search, company screener |
| [company-and-profile.md](references/company-and-profile.md) | Profile, peers, employees, executive comp, M&A, market cap, float |
| [financial-statements.md](references/financial-statements.md) | Income / balance / cash flow (annual, quarter, TTM, as-reported, full XBRL) |
| [ratios-and-valuation.md](references/ratios-and-valuation.md) | Ratios, key metrics, growth, financial scores, owner earnings, EV, DCF |
| [quotes-and-historical.md](references/quotes-and-historical.md) | Real-time quotes, batch quotes, EOD bars, intraday 1m/5m/15m/30m/1h/4h |
| [news-and-articles.md](references/news-and-articles.md) | Stock news, press releases, crypto/forex news, FMP articles |
| [calendars.md](references/calendars.md) | Earnings, dividends, splits, IPOs |
| [analyst-and-ratings.md](references/analyst-and-ratings.md) | Analyst estimates, price targets, ratings, grades |
| [insider-and-institutional.md](references/insider-and-institutional.md) | Insider trades, beneficial ownership, 13F holdings + analytics |
| [sec-filings.md](references/sec-filings.md) | SEC filing search by symbol/CIK/form-type, 8-K, financials, SIC profile |
| [etf-and-mutual-fund.md](references/etf-and-mutual-fund.md) | ETF info, holdings, weights, asset exposure, mutual funds |
| [indexes-crypto-forex-commodities.md](references/indexes-crypto-forex-commodities.md) | Indexes, crypto, forex, commodities, exchange hours |
| [technical-indicators.md](references/technical-indicators.md) | SMA, EMA, WMA, DEMA, TEMA, RSI, ADX, Williams %R, std dev |
| [economics-and-market.md](references/economics-and-market.md) | Treasury rates, economic indicators, calendar, sector/industry performance + PE |
| [esg-and-cot.md](references/esg-and-cot.md) | ESG ratings/disclosures/benchmark, COT reports, government trading |

## Common Patterns

### Bulk fetch with throttling (Python)

```python
import os, time, requests

KEY = os.environ["FMP_API_KEY"]
BASE = "https://financialmodelingprep.com/stable"

def get(endpoint: str, **params) -> list[dict]:
    params["apikey"] = KEY
    r = requests.get(f"{BASE}/{endpoint}", params=params, timeout=15)
    r.raise_for_status()
    data = r.json()
    if isinstance(data, dict) and "Error Message" in data:
        raise RuntimeError(f"FMP error on {endpoint}: {data['Error Message']}")
    return data

profile = get("profile", symbol="AAPL")[0]
income  = get("income-statement", symbol="AAPL", limit=4)
ratios  = get("ratios-ttm", symbol="AAPL")[0]
```

### Bulk fetch (TypeScript / Node)

```ts
const BASE = "https://financialmodelingprep.com/stable";
const KEY  = process.env.FMP_API_KEY!;

async function fmp<T = unknown>(endpoint: string, params: Record<string, string | number> = {}): Promise<T[]> {
  const qs = new URLSearchParams({ ...params, apikey: KEY } as Record<string, string>);
  const r  = await fetch(`${BASE}/${endpoint}?${qs}`);
  if (!r.ok) throw new Error(`FMP ${endpoint}: HTTP ${r.status}`);
  const data = await r.json();
  if (data?.["Error Message"]) throw new Error(`FMP ${endpoint}: ${data["Error Message"]}`);
  return data as T[];
}
```

### Rate limits

The free/starter tier is generous for ad-hoc research but caps requests/minute.
For production backfills, batch with `batch-quote` (up to ~1000 symbols per call)
and respect 429 responses with exponential backoff.

## When to Use FMP vs Other Sources in This Repo

- **FMP** — best for: SEC-grade financial statements, analyst estimates/targets,
  ETF holdings, executive compensation, ESG, M&A, IPOs, COT reports, treasury
  curves, technical indicators on EOD data.
- **Polygon (Massive)** — best for: high-resolution real-time/intraday OHLCV,
  options data, market-wide universe, corporate actions feed.
- **ThetaData** — best for: historical options chains with greeks, IV surfaces.
- **FRED/EIA/yfinance** — already wired through the `macro-domain` skill for
  curated macro/commodity time series.

If a question fits the macro / market-data / options / financials domain skills,
prefer the in-repo pipeline (clean, cached). FMP is the right tool for ad-hoc
or pre-pipeline exploration and for fields not in those tables (executive comp,
analyst grades, ETF holdings, etc.).
