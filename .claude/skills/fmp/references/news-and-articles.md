# FMP — News & Articles

Base: `https://financialmodelingprep.com/stable`

All news endpoints accept `from`, `to`, `page`, `limit`. The per-symbol versions
take `symbols=AAPL,MSFT` (comma-separated). Returns most-recent first.

## Stock news for specific tickers — VERIFIED

`GET /news/stock?symbols=<T1,T2>&from=<>&to=<>&page=<>&limit=<>`

```bash
curl "$B/news/stock?symbols=AAPL&limit=2&apikey=$K"
```

```json
[{ "symbol": "AAPL", "publishedDate": "2026-05-01 17:01:53",
   "publisher": "Reuters",
   "title": "Apple's Cue expects F1 movie sequel, hopes for more global TV expansion",
   "image": null, "site": "reuters.com",
   "text": "A sequel to Brad Pitt's successful F1 Movie is likely...",
   "url": "..." }]
```

## Press releases for specific tickers — VERIFIED

`GET /news/press-releases?symbols=<T1,T2>&from=<>&to=<>&page=<>&limit=<>`

Same shape, sourced from issuer wires (Business Wire, GlobeNewsWire, PR Newswire).

```bash
curl "$B/news/press-releases?symbols=AAPL&limit=2&apikey=$K"
```

## Latest market-wide feeds — VERIFIED

| Endpoint | Source |
|---|---|
| `/news/general-latest` | macro / aggregator news (Bloomberg, Reuters, etc.) |
| `/news/stock-latest` | newest stock-tagged news across all symbols |
| `/news/press-releases-latest` | newest press releases across all symbols |
| `/news/crypto` | crypto-tagged news |
| `/news/forex` | FX-tagged news |

```bash
curl "$B/news/general-latest?limit=2&apikey=$K"
curl "$B/news/crypto?limit=2&apikey=$K"
```

All accept `page` and `limit` for pagination. Each item carries `symbol` (or
`null` for macro/general), `publishedDate`, `publisher`, `title`, `image`,
`site`, `text`, `url`.

## FMP articles — VERIFIED

`GET /fmp-articles?page=<>&limit=<>` — original editorial content from FMP's
research team (HTML body included).

```bash
curl "$B/fmp-articles?limit=2&apikey=$K"
# → [{ "title": "OneMain Holdings (NYSE: OMF) Reports Strong Q1 EPS...",
#       "date": "2026-05-01 19:07:27",
#       "content": "<ul>...</ul>", "tickers": ["OMF"], "image": "...",
#       "link": "..." }, ...]
```

The `content` is HTML, not plain text — strip tags before feeding to LLMs that
don't want markup.

## Patterns

- For "latest news on AAPL" use `/news/stock?symbols=AAPL` (not the latest feed
  filtered client-side).
- For "what happened in the market today" use `/news/general-latest` plus
  `/news/stock-latest`.
- Combine `from=YYYY-MM-DD&to=YYYY-MM-DD` to grab a fixed window for an event
  study.
- Press releases are usually company-issued; the `news/stock` feed is third-party.
