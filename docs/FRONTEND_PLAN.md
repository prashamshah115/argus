# Argus Frontend Enhancement Plan

## Global: Readability Fix

The current UI uses 9–10px fonts extensively. Everything needs a **+2px bump** across the board.

| Element | Current | New |
|---------|---------|-----|
| Section labels | 9–10px | **11–12px** |
| Table cells / mover rows | 11px | **13px** |
| Sidebar items | 13px | **14px** |
| Body text | 13.5px | **14px** |
| Metric values | 20px | **22px** |
| Hero prices | 28–32px | **32–36px** |
| Chart axis labels | 9px | **11px** |
| Badges / pills | 10px | **11–12px** |
| Yield cells, stat labels | 9–10px | **11–12px** |

This is a single CSS sweep — update `index.css`, `DashboardPage.css`, `TickerPage.css`, `ScreenerPage.css`, `ComparePage.css`, `MacroPage.css`, `OptionsPage.css`. No component logic changes.

---

## Color Philosophy

Use color with purpose — every color should communicate something.

| Color Use | Tokens | Meaning |
|-----------|--------|---------|
| **Direction** | `--green` / `--red` | Up/down, profit/loss — ONLY these two |
| **Identity** | `--sector-*` (9 colors) | Which sector — border-left + dim background |
| **Series** | `--chart-1` through `--chart-8` | Distinguishing lines/bars in multi-series charts |
| **Intensity** | `--heat-*` (7-stop scale) | How much — used in heatmap cells, not everywhere |
| **Accent** | `--accent` (blue) | Interactive focus, active state, volume/activity |
| **Surface** | `--bg-*` (4 tiers) | Depth layering — never skip tiers |

**Warm Accent Traces — Pink & Purple**

The existing palette is cold (blue accent, green/red semantic). Add `--chart-8` (pink, `#e879f9`) and `--chart-2` (purple, `#a78bfa`) as trace highlights to break the monotony:

| Where | Color | How |
|-------|-------|-----|
| Active nav item indicator | `--chart-8` (pink) | 3px left border or dot on the active sidebar icon |
| Section divider accents | `--chart-2-dim` (purple 15%) | Subtle top-border gradient on major section cards |
| Options/derivatives badges | `--chart-8` (pink) | "IV", "Greeks", "GEX" labels use pink instead of blue |
| Watchlist sparkline dots | `--chart-2` (purple) | End-dot on sparklines in watchlist cards |
| Screener header row | `--chart-2-dim` | Very subtle purple tint on the sticky header background |
| Ticker page tab active underline | `--chart-8` (pink) | Active tab indicator, replacing blue |
| Macro page chart lines | `--chart-2` (purple) | Yield curves and inflation lines use purple as primary |
| Signals page header | `--chart-8-dim` (pink 15%) | Page header background tint to distinguish from other pages |
| Correlation matrix diagonal | `--chart-2` (purple) | Self-correlation cells get purple fill instead of green |
| Tooltip borders | `--chart-8` at 30% opacity | Adds warmth to hover tooltips across all pages |

These are **traces** — never dominant. Pink and purple should be ~10-15% of the visual weight. Blue remains the primary accent for interactive elements (buttons, focus rings, links). Green/red remain exclusive to direction.

**Rules:**
- A single card uses at most **2 color purposes** (e.g., direction green/red + accent blue)
- Heatmap colors appear only in treemap tiles and table heatmap cells — nowhere else
- Sector colors appear only on sector tiles / sector tags — not on prices or charts
- Dim variants (15% opacity) for backgrounds, solid for text/borders
- Pink (`--chart-8`) is for **labels, indicators, and decorative accents** — never data values
- Purple (`--chart-2`) is for **macro/analytical contexts** and sparkline highlights
- When in doubt, use `--text-muted` and `--border-subtle` — let the data breathe

---

## Phase 1: Dashboard Overhaul

The dashboard is the home screen. Goal: a user opens Argus and in one glance sees market state, their watchlist, sector rotation, options sentiment, and notable signals.

### 1A. Market Pulse Strip (top of page)

Replace the current index cards row with a denser, always-visible strip.

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ SPY 562.41 ▲0.34%  ░░░  QQQ 489.12 ▼0.18%  ░░░  IWM 198.44 ▲0.67%  ░░░  │
│ DIA 421.08 ▲0.21%  ░░░  │  2s10s: +0.34%  │  IV Rank: 42nd pctl          │
└──────────────────────────────────────────────────────────────────────────────┘
```

- Each index: ticker (mono, 12px, `--text-primary`) + price (mono, 15px, bold) + change badge (green/red pill) + inline micro sparkline (48×18px)
- Yield spread and IV percentile rank at the right edge
- Single row, `--bg-secondary` background, `--border-subtle` bottom border
- Data: `getLatestPrices`, `getSparklines`, `getTreasuryYields`, `getIVGauge`

### 1B. Sector Heatmap → Proper Treemap

Keep the existing `TreemapHeatmap` component but make it more prominent:
- Move it higher (row 2, right after the pulse strip)
- Increase height to 420px
- Ensure tiles use the 7-stop `--heat-*` gradient (not binary green/red)
- Add a color legend bar below: red ← neutral → green with % labels

### 1C. Editable Watchlist

Replace hardcoded `WATCHLIST` array with user-managed list:
- Store in `localStorage` under `argus:watchlist`
- Default: `['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META']`
- Add button opens a search dropdown (reuse `searchTickers`)
- Remove via × on each card
- Each card shows: ticker, price (mono, 16px), change badge, 30d sparkline, P/E and mkt cap in muted text below
- Grid: `repeat(auto-fill, minmax(180px, 1fr))`
- Data: `getLatestPrices`, `getSparklines`, `getFinancials` (for P/E)

### 1D. Movers — Compact Table Style

Current movers cards are OK but waste vertical space. Tighten:
- Row height: 32px → keep
- Add rank number column with `--text-muted` color
- Truncate company name at 18 chars
- Add a tiny inline sparkline (40×16px) per mover row
- Header accent color: green for gainers, red for losers, `--accent` for active

### 1E. Derivatives Strip

Keep IV Gauge + P/C Ratio + GEX as a 3-column row. Refinements:
- IV Gauge: make the percentile bar taller (8px → 12px), add gradient fill (blue at low → amber at high)
- P/C Ratio: label the bars with dates on every 5th bar
- GEX: add a vertical dashed line at current price

### 1F. Events Feed (New)

A compact horizontal strip below the watchlist showing upcoming events:

```
┌─ UPCOMING ──────────────────────────────────────────────────────────┐
│ 📅 Apr 7  AAPL ex-div $0.25  │  📄 Apr 8  NVDA 10-Q filed  │ ... │
└─────────────────────────────────────────────────────────────────────┘
```

- Pull from `getDividendCalendar` (next 14 days) and `sec_filings` (recent filings)
- Each event: date (mono, `--text-muted`) + ticker (mono, bold) + event type badge + detail
- Event type badges: dividend = `--chart-3` (green), filing = `--accent` (blue), earnings = `--chart-4` (amber)
- Horizontal scroll, single row, `--bg-secondary` card

---

## Phase 2: Ticker Page Deep Dive

### 2A. Key Statistics — Fill the Gaps

The Overview tab shows `—` for many fields. Fix:
- SDK `getFinancials` now filters null stubs (done)
- Add computed fields: **Free Cash Flow** (operating CF - capex), **Debt/Equity**, **Current Ratio**, **ROE**
- Compute P/E client-side: latest price / trailing 4Q diluted EPS
- Show sector as a colored tag using `--sector-*` tokens
- Layout: 4-column grid, 2 rows of stats + description below

### 2B. Financial Statements Tabs

Replace the single "Financials" tab with 3 sub-tabs: **Income**, **Balance Sheet**, **Cash Flow**.

Each shows:
- **Bar chart** on top: 8 quarters of the key metric (revenue / total assets / operating CF) with quarterly bars colored `--chart-1`, annual overlaid as a line
- **Table** below: full statement data, 8 columns (quarters), rows for each line item
- Numbers right-aligned, mono font, negative values in `--red`
- Row labels left-aligned, `--text-secondary`
- Hover highlights the full column
- Data: `getIncomeStatement`, `getBalanceSheet`, `getCashFlow`

### 2C. Metric Sparklines Row

A dense row of 6 mini charts between the main chart and the tabs:

```
┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐
│Revenue │ │Net Inc │ │  EPS   │ │Gross M%│ │FCF     │ │Debt/Eq │
│ ░░░▓▓▓ │ │ ▓░▓▓░▓ │ │ ░░▓▓▓▓ │ │ ▓▓▓▓▓░ │ │ ░▓▓░▓▓ │ │ ▓▓░░░░ │
│ $39.2M │ │ -$4.3M │ │ -$0.04 │ │ 25.1%  │ │ $2.1M  │ │  1.4x  │
└────────┘ └────────┘ └────────┘ └────────┘ └────────┘ └────────┘
```

- Each mini chart: 100×40px, last 8 quarters, area fill
- Label (11px, `--text-muted`) + sparkline + latest value (14px, mono, `--text-primary`)
- Direction arrow (▲/▼) colored green/red next to value if QoQ change
- Data: `getMetric` for each metric

### 2D. Insider & Institutional Tab (New)

Add a 5th tab: **Ownership**

- **Insider Trades** section: table of recent Form 4 filings
  - Columns: Date, Name, Title, Type (Buy/Sell badge), Shares, Value, Price
  - Buy rows: subtle `--green-dim` background tint
  - Sell rows: subtle `--red-dim` background tint
  - Data: `insider_trades` table

- **Institutional Holders** section: table of 13G/13D filers
  - Columns: Holder, Shares, % of Class, Filed Date, Form Type
  - Data: `institutional_holders` table

### 2E. Events on Chart

Overlay material events as markers on the price chart:
- Small colored dots at the bottom of the chart on event dates
- 10-K/10-Q filing = `--accent` dot, 8-K = `--chart-4` (amber) dot, dividend = `--chart-3` (green) dot
- Hover shows tooltip with event detail
- Data: `sec_filings` + `material_events` + `dividends`

---

## Phase 3: Screener Enhancement

### 3A. Filter Bar

Add a filter row above the table:

```
┌─ FILTERS ────────────────────────────────────────────────────────────────┐
│ Sector: [All ▼]  Mkt Cap: [▪───────▪]  P/E: [▪───────▪]  Change: [▪──▪]│
│                   $100M    $2T       0     100        -10%   +10%       │
└──────────────────────────────────────────────────────────────────────────┘
```

- Sector dropdown (styled select)
- Range sliders for: Market Cap, P/E, Change %, Gross Margin
- All client-side filtering (data already loaded from `getScreenerData`)
- Filter bar: `--bg-secondary`, compact 40px height
- Active filter count badge on the filter icon

### 3B. Heatmap Column

Color-code the Change % column cells using the 7-stop `--heat-*` gradient:
- `-5%` or worse → `--heat-neg-strong` background
- `0%` → `--heat-neutral` background
- `+5%` or better → `--heat-pos-strong` background
- Text stays white/light — the background carries the color signal

### 3C. Inline Sparklines

Add a 30-day sparkline column (60×20px) in the table between Ticker and Price.
- Green line if positive over period, red if negative
- No axes, no labels — pure visual signal
- Load via `getSparklines` for the visible page of tickers

### 3D. Quick-View Panel

Clicking a row opens a slide-out panel on the right (320px wide):
- Ticker + name + exchange
- 90-day candlestick chart (compact, 280×160px)
- Key stats grid (P/E, mkt cap, EPS, margins)
- "Open Full Page →" link
- Close on click-outside or Esc
- Panel slides in from right, 0.2s ease-out

---

## Phase 4: Options Page Enhancement

### 4A. Chain Table

Full options chain grid — the centerpiece:

```
         CALLS                    STRIKE              PUTS
Bid  Ask  Last  Vol   OI  IV  │  560  │  IV  OI   Vol  Last  Ask  Bid
                               │  565  │
                               │  570  │
```

- ITM rows: subtle `--accent-glow` background tint
- IV column: heatmap-colored (`--heat-*`) — low IV = cool, high IV = warm
- Volume cells: bold when vol > OI (unusual activity signal)
- Expiration selector tabs at top
- Data: `getChainTable`

### 4B. OI Walls

Horizontal bar chart showing OI by strike:
- Call OI bars extend right (colored `--chart-3`, green)
- Put OI bars extend left (colored `--chart-5`, red)
- Current price as a vertical dashed line (`--accent`)
- Highlights the max pain strike
- Data: `getOIWalls`

### 4C. IV Term Structure

Line chart of ATM IV across expirations:
- X-axis: expiration dates (or DTE)
- Y-axis: IV %
- Single line, `--chart-1` (blue)
- Contango = normal (upward slope), backwardation = inverted (label it)
- Data: `getIVTermStructure`

### 4D. HV vs IV

Overlay chart comparing historical and implied volatility:
- HV line: `--chart-2` (purple), computed from realized returns
- IV line: `--chart-1` (blue), from ATM options
- Shaded area between them: when IV > HV (options expensive) = `--red-dim`, when HV > IV (options cheap) = `--green-dim`
- Data: `getHVvsIV`

### 4E. Unusual Activity Feed

Scrolling list of unusual options trades:
- Each row: ticker, strike, expiration, type (CALL/PUT badge), volume, OI, vol/OI ratio
- CALL badge: `--chart-3` text on `--chart-3-dim` background
- PUT badge: `--chart-5` text on `--chart-5-dim` background
- Rows sorted by vol/OI ratio descending
- Data: `getUnusualActivity`, `getVolumeGtOI`

---

## Phase 5: Macro Page Enhancement

### 5A. Yield Curve Visualization

Interactive yield curve with time scrubber:
- X-axis: maturities (1M, 3M, 6M, 1Y, 2Y, 3Y, 5Y, 7Y, 10Y, 20Y, 30Y)
- Y-axis: yield %
- Current curve: bold `--chart-1` (blue) line
- 1-year-ago curve: dashed `--text-muted` line for comparison
- Inversion highlight: when short > long, shade that segment `--red-dim`
- Time slider below: scrub through last 2 years, curve animates
- Data: `getYieldCurve`, `getYieldCurveTimeSeries`

### 5B. Macro Small Multiples Grid

6 mini charts in a 3×2 grid:

| CPI (Inflation) | Core CPI | PCE |
| Unemployment | Nonfarm Payrolls | Inflation Expectations |

Each chart:
- 200×120px, area fill with line
- Title (12px, `--text-muted`) + latest value (16px, mono, `--text-primary`)
- Trend arrow (▲/▼) colored green/red
- Y-axis: minimal (start/end labels only)
- Data: `getInflation`, `getLaborMarket`, `getInflationExpectations`

---

## Phase 6: Flow & Signals Page (New)

New nav item: **Signals** (or **Flow**)

### 6A. Unusual Options Flow

Table of the day's unusual options activity across all underlyings:
- Columns: Time, Ticker, Strike, Exp, C/P, Price, Volume, OI, Vol/OI, $ Value
- Color: C/P badge (green call / red put), Vol/OI ratio heatmapped
- Sortable by any column
- Auto-refreshes if data updates

### 6B. Insider Buying Clusters

Tickers where multiple insiders bought recently:
- Card per ticker: ticker + name, count of insider buys (last 90 days), total $ value
- Sorted by buy count descending
- Green left-border on cards (`--chart-3`)

### 6C. 52-Week Highs & Lows

Two compact lists (like the movers cards):
- **New Highs**: tickers where latest close > max(close) over trailing 252 days
- **New Lows**: tickers where latest close < min(close) over trailing 252 days
- Computable from `ohlcv_daily_mv`

### 6D. Dividend Changes

Table of recent dividend increases/decreases:
- Compare latest dividend amount to previous for same ticker
- Increase: green row tint + "▲ 12%" badge
- Decrease: red row tint + "▼ 25%" badge
- Data: `dividends` table, compare consecutive `cash_amount` values per ticker

---

## Implementation Order

| Step | What | Est. Effort | Dependencies |
|------|------|-------------|-------------|
| **0** | Global font size bump (+2px sweep) | 1 hour | None |
| **1A** | Market Pulse Strip | 2 hours | None |
| **1B** | Treemap refinements | 1 hour | None |
| **1C** | Editable Watchlist | 3 hours | None |
| **1D** | Movers tightening | 1 hour | None |
| **1E** | Derivatives strip polish | 1 hour | None |
| **1F** | Events Feed | 3 hours | May need new SDK query |
| **2A** | Key Statistics fix | 2 hours | SDK fix (done) |
| **2B** | Financial Statements tabs | 4 hours | None |
| **2C** | Metric Sparklines row | 3 hours | None |
| **2D** | Ownership tab | 3 hours | Need IPC handlers for insider/institutional |
| **2E** | Events on chart | 3 hours | Need IPC handlers for sec_filings |
| **3A–D** | Screener enhancements | 4 hours | Sparklines need batched loading |
| **4A** | Options Chain Table | 4 hours | SDK ready |
| **4B–E** | Options visualizations | 6 hours | SDK ready |
| **5A** | Yield Curve interactive | 4 hours | SDK ready |
| **5B** | Macro small multiples | 3 hours | SDK ready |
| **6A–D** | Signals page | 6 hours | Some new SDK queries needed |

**Total: ~54 hours of work across 6 phases.**

Start with Phase 0 (font bump) + Phase 1 (dashboard) — that's ~8 hours for immediate visual impact.
