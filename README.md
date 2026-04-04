# Argus

**A desktop financial data explorer built on Electron, React, and ClickHouse.**

Argus provides real-time market dashboards, deep ticker analysis, options analytics, macro indicators, stock screening, and multi-ticker comparison — all powered by a typed SDK querying a ClickHouse analytical store.



---

## Features


| Page          | Description                                                                                                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Dashboard** | Index cards (SPY/QQQ/DIA/IWM), treasury yields, sector heatmap tiles, market treemap, momentum velocity, top movers, IV gauge, put/call ratio, gamma exposure, watchlist with sparklines                    |
| **Ticker**    | Interactive candlestick chart (lightweight-charts) with SMA/EMA/Bollinger overlays, key statistics, quarterly financials (revenue & net income D3 bar chart), dividend history, relative performance vs SPY |
| **Options**   | IV gauge + percentile, ATM IV history, IV term structure, GEX by strike, OI walls, vol skew, put/call ratio, HV vs IV, IV surface heatmap, unusual activity flow, full option chain table                   |
| **Screener**  | Sortable/filterable table of the full universe — sector, market cap, price, change, volume, P/E, with search and sector drill-down                                                                          |
| **Macro**     | Yield curve snapshot, treasury yield time series (2Y/10Y/30Y), 2s10s spread with positive/negative shading, CPI inflation, unemployment, inflation expectations                                             |
| **Compare**   | Multi-ticker normalized performance chart (base-100), return stats table, correlation matrix heatmap, dynamic ticker search and add/remove                                                                  |


---

## Architecture

```
argus/
├── electron/                    # Electron main process
│   ├── main.ts                  # App entry — window, ClickHouse client, IPC
│   ├── preload.ts               # Context-isolated IPC bridge (allowlisted channels)
│   └── ipc-handlers.ts          # 50+ IPC handlers → @dataplat/sdk → ClickHouse
├── src/                         # React renderer (Vite)
│   ├── App.tsx                  # Route definitions
│   ├── main.tsx                 # React entry
│   ├── index.css                # Design tokens + global styles
│   ├── lib/
│   │   └── sdk.ts               # Typed IPC bridge for renderer
│   ├── pages/                   # Dashboard, Ticker, Options, Screener, Macro, Compare
│   └── components/
│       ├── layout/              # AppShell, Sidebar, Topbar
│       └── charts/              # Sparkline, TreemapHeatmap, MomentumChart, GEXChart
├── package.json
├── justfile                     # Just command runner recipes
├── vite.config.ts               # Vite + electron plugin config
├── tsconfig.json                # Frontend TypeScript config
└── tsconfig.electron.json       # Electron TypeScript config
```

### High-Level Data Flow

```mermaid
graph LR
    subgraph Renderer["React Renderer (Vite)"]
        Pages["Pages<br/>Dashboard · Ticker · Options<br/>Screener · Macro · Compare"]
        SDK["lib/sdk.ts<br/>Typed IPC Bridge"]
        Charts["Charts<br/>D3 · Lightweight Charts"]
        Pages --> SDK
        Pages --> Charts
    end

    subgraph Main["Electron Main Process"]
        IPC["ipc-handlers.ts<br/>50+ channel handlers"]
        DP["@dataplat/sdk<br/>Typed ClickHouse Client"]
        IPC --> DP
    end

    subgraph Data["ClickHouse Cloud"]
        CH[("ClickHouse<br/>OHLCV · Options · Financials<br/>Macro · Universe")]
    end

    SDK -- "window.argus.invoke(channel, data)" --> IPC
    DP -- "HTTP/S queries" --> CH
```



### Security Architecture

```mermaid
graph TD
    subgraph Sandboxed["Renderer (sandboxed, no Node)"]
        React["React App"]
        Bridge["window.argus.invoke()"]
        React --> Bridge
    end

    subgraph Preload["preload.ts (context-isolated)"]
        Allow["ALLOWED_CHANNELS<br/>whitelist (50+ channels)"]
        IPC["ipcRenderer.invoke()"]
        Allow --> IPC
    end

    subgraph Main["Main Process (full Node.js)"]
        Handlers["IPC Handlers"]
        Client["DataPlatClient<br/>(credentials here only)"]
        Handlers --> Client
    end

    Bridge -- "contextBridge" --> Allow
    IPC --> Handlers
    Client -- "HTTPS" --> CH[("ClickHouse Cloud")]

    style Sandboxed fill:#1a1a2e,stroke:#5b8cff,color:#e8eaf0
    style Preload fill:#1a1a2e,stroke:#fbbf24,color:#e8eaf0
    style Main fill:#1a1a2e,stroke:#34d399,color:#e8eaf0
```



### IPC Channel Domains

```mermaid
graph LR
    subgraph Channels["IPC Channel Map"]
        direction TB
        OHLCV["argus:ohlcv:*<br/>get · multi · returns · latest"]
        FIN["argus:financials:*<br/>get · metric"]
        UNI["argus:universe:*<br/>list · search · detail · sectors"]
        DIV["argus:dividends:*<br/>get · calendar"]
        MACRO["argus:macro:*<br/>yields · yieldcurve · inflation<br/>labor · inflexp"]
        OPT["argus:options:*<br/>chain · expirations · ivsurface<br/>ivskew · greeks · ivhistory · oi · volume"]
        MKT["argus:market:*<br/>movers · active · sectors · sparklines<br/>treemap · momentum · screener · correlation"]
        DRV["argus:deriv:*<br/>ivhistory · ivgauge · pcratio · gex<br/>termstructure · skew · unusual<br/>volgtoi · chain · hviv · oiwalls"]
        SQL["argus:sql:*<br/>query · schema"]
        STS["argus:status:*<br/>ping"]
    end

    style OHLCV fill:#111318,stroke:#5b8cff,color:#e8eaf0
    style FIN fill:#111318,stroke:#a78bfa,color:#e8eaf0
    style UNI fill:#111318,stroke:#34d399,color:#e8eaf0
    style DIV fill:#111318,stroke:#fbbf24,color:#e8eaf0
    style MACRO fill:#111318,stroke:#fb923c,color:#e8eaf0
    style OPT fill:#111318,stroke:#f87171,color:#e8eaf0
    style MKT fill:#111318,stroke:#38bdf8,color:#e8eaf0
    style DRV fill:#111318,stroke:#e879f9,color:#e8eaf0
    style SQL fill:#111318,stroke:#8b90a0,color:#e8eaf0
    style STS fill:#111318,stroke:#34d399,color:#e8eaf0
```



### Page → Data Dependencies

```mermaid
graph TD
    subgraph Pages
        DASH["Dashboard"]
        TICK["Ticker/:ticker"]
        OPTS["Options/:underlying"]
        SCRN["Screener"]
        MACR["Macro"]
        COMP["Compare"]
    end

    subgraph Data["SDK Query Functions"]
        LP["getLatestPrices"]
        SP["getSparklines"]
        TY["getTreasuryYields"]
        TM["getTopMovers"]
        MA["getMostActive"]
        SEC["getSectorPerformance"]
        TREE["getTreemapData"]
        MOM["getMomentumVelocity"]
        IVG["getIVGauge"]
        PCR["getPutCallRatio"]
        GEX["getGEX"]
        OHLCV["getOHLCV"]
        INFO["getTicker"]
        FIN["getFinancials"]
        DIV["getDividends"]
        SPL["getSplits"]
        IVH["getATMIVHistory"]
        IVT["getIVTermStructure"]
        OIW["getOIWalls"]
        IVS["getIVSurface"]
        HVI["getHVvsIV"]
        SCR["getScreenerData"]
        YC["getYieldCurve"]
        INF["getInflation"]
        LAB["getLaborMarket"]
        CORR["getCorrelationMatrix"]
    end

    DASH --> LP & SP & TY & TM & MA & SEC & TREE & MOM & IVG & PCR & GEX
    TICK --> OHLCV & INFO & FIN & DIV & SPL
    OPTS --> IVG & IVH & PCR & GEX & IVT & OIW & IVS & HVI
    SCRN --> SCR
    MACR --> TY & YC & INF & LAB
    COMP --> OHLCV & LP & CORR

    style Pages fill:#0a0b0e,stroke:#5b8cff,color:#e8eaf0
    style Data fill:#0a0b0e,stroke:#34d399,color:#e8eaf0
```



---

## Tech Stack


| Layer            | Technology                                                                                                             |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Desktop shell    | Electron 35, context-isolated, sandboxed renderer                                                                      |
| Frontend         | React 19, React Router 7, Vite 6                                                                                       |
| Charting         | [Lightweight Charts](https://tradingview.github.io/lightweight-charts/) (candlestick/OHLCV), D3.js 7 (everything else) |
| Icons            | Lucide React                                                                                                           |
| Data access      | `@dataplat/sdk` — typed, read-only ClickHouse client                                                                   |
| Analytical store | ClickHouse Cloud                                                                                                       |
| Build            | Vite + `vite-plugin-electron`, TypeScript 5.7                                                                          |
| Packaging        | Electron Forge (DMG/ZIP)                                                                                               |
| Task runner      | [Just](https://github.com/casey/just)                                                                                  |


### Design System

Dark-mode layered surfaces with a vibrant multi-color palette:

- **Typography:** DM Sans (UI), JetBrains Mono (data/code), Fraunces (display)
- **Surfaces:** 4-tier depth (`#0a0b0e` → `#111318` → `#181b22` → `#1e2230`)
- **Colors:** 8-color chart palette with dim variants for fills and backgrounds
- **Semantics:** Green `#34d399` (bullish), Red `#f87171` (bearish), Amber `#fbbf24` (neutral), Accent `#5b8cff`

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9
- **ClickHouse** instance (cloud or local) with ingested data
- **[Just](https://github.com/casey/just)** command runner (optional but recommended)
- **@dataplat/sdk** — lives at `../argus-dataplat/sdk/` (file-linked dependency)

### Setup

```bash
# Clone the repo
git clone <repo-url> && cd argus

# Install dependencies (app + SDK)
just setup
# — or manually:
cd ../argus-dataplat/sdk && npm install
cd ../argus && npm install

# Configure ClickHouse connection
cp .env.example .env
# Edit .env with your ClickHouse credentials:
#   CLICKHOUSE_HOST=<host>
#   CLICKHOUSE_PORT=8443
#   CLICKHOUSE_USER=default
#   CLICKHOUSE_PASSWORD=<password>
#   CLICKHOUSE_DATABASE=default
```

### Development

```bash
# Start dev server (Vite + Electron hot reload)
just dev
# — or:
npm run dev

# Vite-only (opens in browser, no Electron)
just dev-web
```

### Build & Package

```bash
# Full typecheck
just typecheck            # or: npm run typecheck

# Build (frontend + electron)
just build                # or: npm run build

# Build everything (SDK + app)
just all

# Package as Electron app
just package              # or: npm run package

# Package as macOS DMG
just make                 # or: npm run make
```

### Utilities

```bash
# Check ClickHouse connection
just ping

# Show ClickHouse table stats (row counts, sizes)
just db-stats

# Test SDK against live ClickHouse
just sdk-test

# Clean all build artifacts
just clean
```

---

## Environment Variables


| Variable              | Description         | Default              |
| --------------------- | ------------------- | -------------------- |
| `CLICKHOUSE_HOST`     | ClickHouse hostname | `*.clickhouse.cloud` |
| `CLICKHOUSE_PORT`     | ClickHouse port     | `8443`               |
| `CLICKHOUSE_USER`     | ClickHouse username | `default`            |
| `CLICKHOUSE_PASSWORD` | ClickHouse password | *(required)*         |
| `CLICKHOUSE_DATABASE` | ClickHouse database | `default`            |


---

## DataPlat SDK

Argus never writes raw SQL. All ClickHouse access goes through `@dataplat/sdk`, a typed TypeScript SDK that lives in a sibling repo (`../argus-dataplat/sdk/`).

The SDK provides query functions organized by domain:


| Module          | Functions                                                                                                                                                                               |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **ohlcv**       | `getOHLCV`, `getOHLCVMulti`, `getReturns`, `getLatestPrices`                                                                                                                            |
| **financials**  | `getFinancials`, `getMetric`                                                                                                                                                            |
| **universe**    | `getUniverse`, `searchTickers`, `getTicker`, `getSectors`                                                                                                                               |
| **dividends**   | `getDividends`, `getDividendCalendar`                                                                                                                                                   |
| **splits**      | `getSplits`                                                                                                                                                                             |
| **macro**       | `getTreasuryYields`, `getYieldCurve`, `getInflation`, `getLaborMarket`, `getInflationExpectations`                                                                                      |
| **options**     | `getOptionChain`, `getExpirations`, `getIVSurface`, `getIVSkew`, `getGreeksSnapshot`, `getIVHistory`, `getOpenInterestProfile`, `getVolumeProfile`                                      |
| **market**      | `getTopMovers`, `getMostActive`, `getSectorPerformance`, `getSparklines`, `getTreemapData`, `getMomentumVelocity`, `getScreenerData`, `getCorrelationMatrix`                            |
| **derivatives** | `getATMIVHistory`, `getIVGauge`, `getPutCallRatio`, `getGEX`, `getIVTermStructure`, `getSkewHistory`, `getHVvsIV`, `getOIWalls`, `getUnusualActivity`, `getVolumeGtOI`, `getChainTable` |
| **sql**         | `rawQuery`, `getSchema`                                                                                                                                                                 |
| **utils**       | `formatCurrency`, `formatPercent`, `formatLargeNumber`, `formatDate`, `formatVolume`, `computeSMA`, `computeEMA`, `computeBollingerBands`, `normalizeToBase100`                         |


---

## Project Structure

```
argus/
├── electron/
│   ├── main.ts                 # Electron entry — BrowserWindow, DataPlatClient, IPC init
│   ├── preload.ts              # Context-isolated bridge — 50+ allowlisted IPC channels
│   └── ipc-handlers.ts         # All IPC handler registrations → SDK calls
├── src/
│   ├── App.tsx                 # React Router setup (6 routes)
│   ├── main.tsx                # React entry point
│   ├── index.css               # Design tokens, CSS variables, global styles
│   ├── lib/
│   │   └── sdk.ts              # Typed renderer-side SDK (IPC invoke wrappers)
│   ├── pages/
│   │   ├── DashboardPage.tsx   # Market overview — indices, movers, treemap, derivatives
│   │   ├── TickerPage.tsx      # Single-stock deep dive — chart, financials, dividends
│   │   ├── OptionsPage.tsx     # Options analytics — IV, greeks, flow, chain
│   │   ├── ScreenerPage.tsx    # Filterable/sortable stock universe table
│   │   ├── MacroPage.tsx       # Macro indicators — yields, inflation, labor
│   │   └── ComparePage.tsx     # Multi-ticker comparison — performance, correlation
│   ├── components/
│   │   ├── layout/
│   │   │   ├── AppShell.tsx    # Grid shell — sidebar + topbar + content
│   │   │   ├── Sidebar.tsx     # Icon rail navigation (5 routes)
│   │   │   └── Topbar.tsx      # Draggable title bar
│   │   └── charts/
│   │       ├── Sparkline.tsx   # Inline mini price sparkline (SVG)
│   │       ├── TreemapHeatmap.tsx  # D3 treemap with daily change heatmap
│   │       ├── MomentumChart.tsx   # Weekly momentum velocity bars
│   │       └── GEXChart.tsx    # Gamma exposure by strike
│   └── types/
│       └── electron.d.ts       # Window.argus type declaration
├── justfile                    # Task runner recipes
├── vite.config.ts              # Vite + electron plugin
├── tsconfig.json               # Frontend TS config
├── tsconfig.electron.json      # Electron TS config
└── package.json
```

---

