# Argus Frontend Refactor Plan

> **Scope**: Complete frontend redesign — new component library, modern tooling, unified layout system, professional UX.
> **Philosophy**: Rip out all ad-hoc CSS. Replace with Tailwind + shadcn/ui primitives. Extract shared components. Add data-fetching layer. Ship a coherent product, not 7 separate pages.

---

## Table of Contents

1. [New Tech Stack](#1-new-tech-stack)
2. [New Directory Structure](#2-new-directory-structure)
3. [Phase 0 — Tooling & Infrastructure](#3-phase-0--tooling--infrastructure)
4. [Phase 1 — Design Tokens & Tailwind Config](#4-phase-1--design-tokens--tailwind-config)
5. [Phase 2 — Shared UI Component Library](#5-phase-2--shared-ui-component-library)
6. [Phase 3 — Data Layer (TanStack Query)](#6-phase-3--data-layer-tanstack-query)
7. [Phase 4 — Layout Architecture](#7-phase-4--layout-architecture)
8. [Phase 5 — Chart System](#8-phase-5--chart-system)
9. [Phase 6 — Page Rewrites](#9-phase-6--page-rewrites)
10. [Phase 7 — Navigation & Power Features](#10-phase-7--navigation--power-features)
11. [Phase 8 — Polish & Motion](#11-phase-8--polish--motion)
12. [Migration Strategy](#12-migration-strategy)
13. [Files to Delete](#13-files-to-delete)
14. [Dependency Changelist](#14-dependency-changelist)
15. [Risk & Open Questions](#15-risk--open-questions)

---

## 1. New Tech Stack

### Adding

| Library | Version | Purpose | Replaces |
|---------|---------|---------|----------|
| **tailwindcss** | v4 | Utility-first CSS | All 9 hand-written CSS files (1,946 lines) |
| **@tailwindcss/vite** | latest | Vite integration for Tailwind v4 | — |
| **shadcn/ui** | latest | Headless component primitives (Button, Dialog, Table, Tabs, Tooltip, Popover, Command, DropdownMenu, Sheet, Skeleton, Badge, Card, Separator) | All bespoke UI components |
| **tailwind-merge** | latest | Deduplicate Tailwind classes (shadcn dep) | — |
| **clsx** | latest | Conditional class composition (shadcn dep) | — |
| **class-variance-authority** | latest | Component variant API (shadcn dep) | — |
| **@tanstack/react-query** | v5 | Data fetching, caching, stale-while-revalidate, retry, refetch | Raw `useState` + `useEffect` fetch pattern on every page |
| **cmdk** | latest | Command palette (⌘K) — accessible, composable, fast | Sidebar ticker search + Topbar search (two duplicates) |
| **nuqs** | latest | Type-safe URL search params as state | Ad-hoc `useState` for filters, sort, tabs |
| **framer-motion** | latest | Layout animations, page transitions, mount/unmount | No animations currently |
| **sonner** | latest | Toast notifications | `console.error` on API failures |
| **recharts** | v2 | Declarative React charts (line, bar, area, composed) | 8 bespoke D3 chart components inlined across pages |
| **@radix-ui/react-slot** | latest | shadcn `asChild` pattern | — |

### Keeping (unchanged)

| Library | Why |
|---------|-----|
| **react** 19 + **react-dom** 19 | Already latest |
| **react-router-dom** v7 | Works fine, no need to switch |
| **lightweight-charts** | Best-in-class for candlestick/OHLCV. Keep for TickerPage chart tab |
| **d3** | Keep for treemap layout (`d3.treemap`) and IV surface heatmap — too custom for Recharts |
| **lucide-react** | Icon library, already using. shadcn uses it too |
| **@dataplat/sdk** | Data layer — untouched |
| **vite** 6 + **vite-plugin-electron** | Build tooling — untouched |

### Removing

| Library | Reason |
|---------|--------|
| All `.css` files | Replaced by Tailwind utility classes |

---

## 2. New Directory Structure

```
src/
├── app.tsx                          # Routes + providers wrapper
├── main.tsx                         # ReactDOM entry
├── globals.css                      # Tailwind directives + CSS custom properties (tokens only)
│
├── components/
│   ├── ui/                          # shadcn/ui primitives (auto-generated)
│   │   ├── button.tsx
│   │   ├── card.tsx
│   │   ├── badge.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── tooltip.tsx
│   │   ├── popover.tsx
│   │   ├── command.tsx              # cmdk-based command palette
│   │   ├── dialog.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── skeleton.tsx
│   │   ├── separator.tsx
│   │   ├── sheet.tsx                # Slide-over panel
│   │   ├── scroll-area.tsx
│   │   ├── toggle-group.tsx
│   │   └── sonner.tsx               # Toast provider
│   │
│   ├── data/                        # Domain-specific data display components
│   │   ├── metric-card.tsx          # Label + value + trend + badge (universal)
│   │   ├── change-badge.tsx         # ▲/▼ percent with green/red bg
│   │   ├── sparkline.tsx            # Tiny inline SVG chart (keep custom — too small for Recharts)
│   │   ├── ticker-pill.tsx          # Colored pill with dot + ticker + optional remove
│   │   ├── sector-tag.tsx           # Sector name with identity color
│   │   ├── mover-row.tsx            # Rank + ticker + name + price + change (reusable)
│   │   ├── data-table.tsx           # Sortable, filterable table built on shadcn Table + TanStack Table
│   │   ├── heat-cell.tsx            # Table cell with intensity background
│   │   └── empty-state.tsx          # Icon + message + optional action button
│   │
│   ├── charts/                      # Chart components (Recharts wrappers + custom D3)
│   │   ├── line-chart.tsx           # Recharts: single/multi-line with area fill (replaces 3 D3 components)
│   │   ├── bar-chart.tsx            # Recharts: vertical bars with threshold lines
│   │   ├── dual-axis-chart.tsx      # Recharts: two Y-axes (HV vs IV, etc.)
│   │   ├── treemap-heatmap.tsx      # D3: keep custom — squarify + heatmap color is too specific
│   │   ├── gex-chart.tsx            # D3: keep custom — dual-sided bar chart
│   │   ├── momentum-chart.tsx       # Recharts: positive/negative bar chart
│   │   ├── iv-surface.tsx           # D3: keep custom — 2D heatmap grid
│   │   ├── oi-walls-chart.tsx       # Recharts: grouped bar chart
│   │   ├── sparkline.tsx            # Raw SVG (keep — too simple for a library)
│   │   ├── yield-curve-chart.tsx    # Recharts: bar chart with gradient colors
│   │   ├── spread-chart.tsx         # Recharts: area chart with pos/neg fill
│   │   └── chart-container.tsx      # Shared wrapper: title, loading skeleton, resize
│   │
│   ├── layout/
│   │   ├── app-shell.tsx            # Top-level grid: sidebar + topbar + content
│   │   ├── sidebar.tsx              # Icon rail with grouped nav + command trigger
│   │   ├── topbar.tsx               # Draggable titlebar, connection status
│   │   ├── page-header.tsx          # Standardized: icon + title + subtitle + right-slot
│   │   ├── page-shell.tsx           # Standard page: header + scrollable content with sections
│   │   ├── fullbleed-shell.tsx      # Full-bleed page: toolbar + edge-to-edge content (Ticker, Options)
│   │   └── section.tsx              # Named content section with proper vertical spacing
│   │
│   └── command-palette.tsx          # ⌘K: search tickers, navigate pages, run actions
│
├── hooks/
│   ├── use-ticker-data.ts           # TanStack Query: OHLCV + info + financials for a ticker
│   ├── use-latest-prices.ts         # TanStack Query: batch latest prices with shared cache
│   ├── use-sparklines.ts            # TanStack Query: sparkline data with dedup
│   ├── use-watchlist.ts             # localStorage-backed watchlist with add/remove/reorder
│   ├── use-connection-status.ts     # Polling ping() — single global instance
│   ├── use-screener.ts              # TanStack Query: screener data
│   ├── use-options-analytics.ts     # TanStack Query: all options analytics for an underlying
│   ├── use-options-chain.ts         # TanStack Query: chain table for underlying + expiration
│   ├── use-macro-data.ts            # TanStack Query: all macro datasets
│   ├── use-dashboard-data.ts        # TanStack Query: everything the dashboard needs (parallel)
│   ├── use-compare-data.ts          # TanStack Query: multi-OHLCV + correlation for compare page
│   ├── use-signals-data.ts          # TanStack Query: 52w highs/lows + div changes
│   └── use-keyboard.ts             # Global keyboard shortcut registration
│
├── lib/
│   ├── sdk.ts                       # IPC bridge (keep as-is)
│   ├── query-client.ts              # TanStack QueryClient config (staleTime, gcTime, retry)
│   ├── utils.ts                     # cn() helper, formatters, shared utilities
│   └── constants.ts                 # Route paths, default tickers, cache keys, spacing tokens
│
├── pages/
│   ├── dashboard/
│   │   ├── page.tsx                 # Dashboard composition (assembles sections)
│   │   ├── market-pulse.tsx         # Sticky index strip
│   │   ├── treemap-section.tsx      # Treemap + legend
│   │   ├── sector-momentum.tsx      # 2-col: sectors + momentum
│   │   ├── derivatives-strip.tsx    # IV gauge + P/C ratio + GEX
│   │   ├── movers-section.tsx       # 3-col: gainers + losers + active
│   │   └── watchlist-section.tsx    # Editable watchlist grid
│   │
│   ├── ticker/
│   │   ├── page.tsx                 # TickerPage composition (toolbar + chart/company tabs)
│   │   ├── chart-tab.tsx            # lightweight-charts candlestick with overlays
│   │   ├── company-tab.tsx          # Fundamentals view
│   │   ├── hero-metrics.tsx         # Top-line stats (Market Cap, P/E, Revenue, etc.)
│   │   ├── financials-table.tsx     # Quarterly income/balance/cash flow
│   │   └── dividends-splits.tsx     # Dividend history + stock splits
│   │
│   ├── options/
│   │   ├── page.tsx                 # OptionsPage composition (toolbar + tab routing)
│   │   ├── analytics-tab.tsx        # IV history, term structure, skew, GEX, OI, surface
│   │   ├── flow-tab.tsx             # Unusual activity + Vol > OI tables
│   │   └── chain-tab.tsx            # Options chain grid with expiration selector
│   │
│   ├── screener/
│   │   └── page.tsx                 # Screener with filters + sortable data-table
│   │
│   ├── macro/
│   │   └── page.tsx                 # Macro dashboard with small multiples
│   │
│   ├── compare/
│   │   └── page.tsx                 # Compare with ticker bar + indexed perf + correlation
│   │
│   └── signals/
│       └── page.tsx                 # Signals: 52w highs/lows + dividend changes
│
└── providers/
    └── app-providers.tsx            # QueryClientProvider + ToastProvider + RouterProvider
```

### File Count Comparison

| | Before | After |
|---|---|---|
| TSX components | 18 files, 3,471 lines | ~55 files, smaller each |
| CSS files | 9 files, 1,946 lines | 1 file (`globals.css`, ~80 lines — tokens only) |
| Hooks | 0 | 13 |
| Largest file | `OptionsPage.tsx` at 613 lines | Target: nothing over 200 lines |

---

## 3. Phase 0 — Tooling & Infrastructure

**Goal**: Install dependencies, configure Tailwind v4 + shadcn/ui, set up path aliases, get a blank shell running.

### Steps

1. **Install core dependencies**
   ```bash
   npm install tailwindcss @tailwindcss/vite
   npm install tailwind-merge clsx class-variance-authority
   npm install @tanstack/react-query
   npm install cmdk sonner framer-motion recharts nuqs
   npm install @radix-ui/react-slot @radix-ui/react-tooltip @radix-ui/react-popover
   npm install @radix-ui/react-dialog @radix-ui/react-dropdown-menu
   npm install @radix-ui/react-tabs @radix-ui/react-toggle-group
   npm install @radix-ui/react-scroll-area @radix-ui/react-separator
   ```

2. **Configure Tailwind v4** — Tailwind v4 uses CSS-first configuration, no `tailwind.config.js`:
   - Create `src/globals.css` with `@import "tailwindcss"` and `@theme` block containing all Argus design tokens
   - Add `@tailwindcss/vite` plugin to `vite.config.ts`

3. **Initialize shadcn/ui**
   ```bash
   npx shadcn@latest init
   ```
   - Select: New York style, Zinc base color (we override everything), CSS variables: yes
   - This creates `components.json` and the `cn()` utility

4. **Add shadcn components one by one**
   ```bash
   npx shadcn@latest add button card badge table tabs tooltip popover
   npx shadcn@latest add command dialog dropdown-menu skeleton separator
   npx shadcn@latest add scroll-area sheet toggle-group
   npx shadcn@latest add sonner
   ```

5. **Set up TanStack Query**
   - Create `src/lib/query-client.ts` with `QueryClient` config
   - Create `src/providers/app-providers.tsx` wrapping `QueryClientProvider`
   - Wire into `main.tsx`

6. **Create `src/lib/utils.ts`**
   ```typescript
   import { type ClassValue, clsx } from "clsx"
   import { twMerge } from "tailwind-merge"

   export function cn(...inputs: ClassValue[]) {
     return twMerge(clsx(inputs))
   }
   ```

7. **Verify**: Run `npm run dev` — blank app loads with Tailwind working, no CSS files imported.

### Deliverables
- [ ] All dependencies installed
- [ ] Tailwind v4 + Vite plugin configured
- [ ] shadcn/ui initialized with all primitives added
- [ ] TanStack Query provider in place
- [ ] `cn()` utility working
- [ ] `npm run typecheck` passes
- [ ] `npm run dev` shows blank shell

---

## 4. Phase 1 — Design Tokens & Tailwind Config

**Goal**: Translate the entire Argus design system into Tailwind v4's `@theme` block so every token is available as a utility class.

### `src/globals.css`

```css
@import "tailwindcss";

@theme {
  /* ── Surfaces ──────────────────────────────────── */
  --color-surface-primary: #0a0b0e;
  --color-surface-secondary: #111318;
  --color-surface-tertiary: #181b22;
  --color-surface-hover: #1e2230;

  /* ── Borders ───────────────────────────────────── */
  --color-border-default: #252a36;
  --color-border-subtle: #1c2028;

  /* ── Text ──────────────────────────────────────── */
  --color-text-primary: #e8eaf0;
  --color-text-secondary: #8b90a0;
  --color-text-muted: #555b6e;

  /* ── Accent ────────────────────────────────────── */
  --color-accent: #5b8cff;
  --color-accent-dim: #3d6ae0;
  --color-accent-glow: oklch(61.48% 0.1568 262.76 / 0.08);

  /* ── Semantic ──────────────────────────────────── */
  --color-positive: #34d399;
  --color-positive-dim: oklch(76.67% 0.1294 166.11 / 0.12);
  --color-negative: #f87171;
  --color-negative-dim: oklch(70.42% 0.1573 22.22 / 0.12);
  --color-warning: #fbbf24;

  /* ── Chart palette (8 colors) ──────────────────── */
  --color-chart-1: #5b8cff;
  --color-chart-2: #a78bfa;
  --color-chart-3: #34d399;
  --color-chart-4: #fbbf24;
  --color-chart-5: #f87171;
  --color-chart-6: #fb923c;
  --color-chart-7: #38bdf8;
  --color-chart-8: #e879f9;

  /* ── Heatmap scale (7 stops) ───────────────────── */
  --color-heat-neg-strong: #dc2626;
  --color-heat-neg: #ef4444;
  --color-heat-neg-light: #f87171;
  --color-heat-neutral: #374151;
  --color-heat-pos-light: #34d399;
  --color-heat-pos: #10b981;
  --color-heat-pos-strong: #059669;

  /* ── Sector identity ───────────────────────────── */
  --color-sector-tech: #5b8cff;
  --color-sector-finance: #a78bfa;
  --color-sector-energy: #fb923c;
  --color-sector-pharma: #34d399;
  --color-sector-retail: #fbbf24;
  --color-sector-utilities: #38bdf8;
  --color-sector-services: #e879f9;
  --color-sector-food: #f97316;
  --color-sector-other: #6b7280;

  /* ── Typography ────────────────────────────────── */
  --font-sans: 'DM Sans', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
  --font-display: 'Fraunces', serif;

  /* ── Spacing scale (extends default) ───────────── */
  --spacing-section: 2rem;     /* 32px — between major sections */
  --spacing-card-gap: 0.75rem; /* 12px — between cards in a group */

  /* ── Border radius ─────────────────────────────── */
  --radius-xs: 3px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --radius-pill: 20px;

  /* ── Animation ─────────────────────────────────── */
  --animate-duration-micro: 120ms;
  --animate-duration-normal: 150ms;
  --animate-duration-slow: 300ms;
}

/* ── Global reset ────────────────────────────────── */
html, body, #root {
  height: 100%;
  overflow: hidden;
}

body {
  background: var(--color-surface-primary);
  color: var(--color-text-secondary);
  -webkit-font-smoothing: antialiased;
}

/* ── Scrollbars ──────────────────────────────────── */
::-webkit-scrollbar { width: 5px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--color-border-default); border-radius: 3px; }

/* ── Electron drag ───────────────────────────────── */
.titlebar-drag { -webkit-app-region: drag; }
.titlebar-no-drag { -webkit-app-region: no-drag; }
```

### What This Enables

Every design token becomes a Tailwind utility:
- `bg-surface-primary`, `bg-surface-secondary`, `bg-surface-tertiary`
- `text-text-primary`, `text-text-muted`
- `border-border-subtle`
- `text-positive`, `text-negative`, `bg-positive-dim`
- `text-chart-1`, `bg-chart-3/15` (with opacity)
- `font-mono`, `font-display`

### Deliverables
- [ ] `globals.css` with full `@theme` block
- [ ] All 9 old CSS files no longer imported
- [ ] Can use `className="bg-surface-secondary text-text-primary font-mono"` and it works
- [ ] shadcn components pick up the custom theme

---

## 5. Phase 2 — Shared UI Component Library

**Goal**: Build the reusable components that every page will consume. These sit between shadcn primitives and page-level composition.

### 2a. `components/data/metric-card.tsx`

The single most reused pattern in the app. Replaces `HeroCard` (Dashboard), `HeroCard` (Ticker), `opt-hero-card` (Options), `MacroMetricHeader` (Macro).

```
┌───────────────────────────┐
│  LABEL (muted, uppercase) │
│  $1,234.56  ▲ 2.3%   ╱╲  │  ← value (mono, large) + badge + sparkline
│  Subtitle text            │
└───────────────────────────┘
```

Props: `label`, `value`, `change?`, `trend?: number[]`, `subtitle?`, `accent?: Color`, `size?: 'sm' | 'md' | 'lg'`

### 2b. `components/data/change-badge.tsx`

Replaces 6+ different badge implementations. Green bg + ▲ for positive, red bg + ▼ for negative.

Props: `value: number`, `format?: 'percent' | 'currency' | 'number'`

### 2c. `components/data/ticker-pill.tsx`

Used in Compare page (ticker bar), Watchlist (removable pills), search results.

Props: `ticker`, `color?`, `onRemove?`, `onClick?`

### 2d. `components/data/mover-row.tsx`

The ranked ticker row used in Dashboard movers and Signals 52w lists.

Props: `rank`, `ticker`, `name`, `price`, `change`, `volume?`, `onClick`

### 2e. `components/data/data-table.tsx`

A generic sortable/filterable table built on shadcn `Table` + `@tanstack/react-table`.

```bash
npm install @tanstack/react-table
```

Features:
- Column definitions as props
- Built-in sort (click header)
- Built-in heat-cell rendering for numeric columns
- Sticky header
- Row click handler
- Keyboard navigation

Replaces: Screener table, Signals dividend table, Options flow tables, Compare returns table, Financial statements table.

### 2f. `components/data/empty-state.tsx`

Consistent empty/error/loading states.

Props: `icon?`, `title`, `description?`, `action?: { label, onClick }`

### 2g. `components/data/heat-cell.tsx`

Table cell with background intensity proportional to value.

Props: `value`, `max`, `color`, `children`

### Deliverables
- [ ] All 7 data components built with Tailwind classes only
- [ ] Each component has a few variants via CVA
- [ ] Storybook-testable (or at least a scratch page to eyeball them)
- [ ] Zero CSS files — pure utility classes

---

## 6. Phase 3 — Data Layer (TanStack Query)

**Goal**: Replace every `useState` + `useEffect` fetch pattern with TanStack Query hooks. Add caching, stale-while-revalidate, error boundaries, and shared state.

### Query Client Configuration

```typescript
// src/lib/query-client.ts
import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,       // 1 min — price data
      gcTime: 5 * 60_000,      // 5 min garbage collection
      retry: 2,
      refetchOnWindowFocus: false, // Electron — not meaningful
    },
  },
});
```

### Hook Design

Each hook wraps one or more SDK calls and returns `{ data, isLoading, error, refetch }`.

**Key hooks and their cache keys:**

| Hook | Cache Key | Stale Time | SDK Calls |
|---|---|---|---|
| `useDashboardData()` | `['dashboard']` | 60s | `getLatestPrices`, `getSparklines`, `getTreasuryYields`, `getTopMovers`, `getMostActive`, `getSectorPerformance`, `getTreemapData`, `getMomentumVelocity`, `getIVGauge`, `getPutCallRatio`, `getGEX` |
| `useLatestPrices(tickers)` | `['prices', tickers]` | 60s | `getLatestPrices` |
| `useSparklines(tickers, days)` | `['sparklines', tickers, days]` | 60s | `getSparklines` |
| `useTickerData(ticker)` | `['ticker', ticker]` | 60s | `getOHLCV`, `getTicker`, `getFinancials`, `getDividends`, `getSplits` |
| `useOptionsAnalytics(underlying)` | `['options-analytics', underlying]` | 60s | 12 parallel SDK calls |
| `useOptionsChain(underlying, exp)` | `['chain', underlying, exp]` | 30s | `getChainTable` |
| `useScreener()` | `['screener']` | 120s | `getScreenerData` |
| `useMacroData()` | `['macro']` | 300s | `getTreasuryYields`, `getYieldCurve`, `getInflation`, `getLaborMarket`, `getInflationExpectations` |
| `useCompareData(tickers, period)` | `['compare', tickers, period]` | 60s | `getOHLCVMulti`, `getLatestPrices`, `getCorrelationMatrix` |
| `useSignalsData()` | `['signals']` | 120s | 3 SDK calls (move raw SQL to SDK first) |
| `useWatchlist()` | localStorage + `useLatestPrices` | — | Composition hook |
| `useConnectionStatus()` | `['ping']` | 30s | `ping()` |

### Shared Price Cache

The critical insight: `useLatestPrices` is called by Dashboard (indices + watchlist), Compare, and Screener. With TanStack Query, all three share the same cache entry keyed by ticker set. Navigate away and back — instant.

### Error Handling

Replace `console.error` everywhere with:
- TanStack Query's `error` state → rendered by `<EmptyState variant="error" />` in each page
- Toast notifications via `sonner` for transient errors
- `queryClient.setDefaultOptions({ mutations: { onError: (err) => toast.error(err.message) } })`

### Deliverables
- [ ] `query-client.ts` configured
- [ ] `QueryClientProvider` in `app-providers.tsx`
- [ ] All 13 hooks implemented
- [ ] No `useState`+`useEffect` fetch pattern remains in any page
- [ ] Navigating away and back to a page is instant (cached)
- [ ] API errors show toasts, not console.error

---

## 7. Phase 4 — Layout Architecture

**Goal**: Build a coherent spatial system. Two page modes (standard + full-bleed), sticky landmarks, consistent section spacing, grouped sidebar.

### 4a. `app-shell.tsx` — The Root Layout

```
┌──────┬────────────────────────────────────────────┐
│      │  Topbar (48px, draggable)                   │
│  56px├────────────────────────────────────────────┤
│      │                                            │
│ Side │  <Outlet />  (page content)                │
│ bar  │                                            │
│      │                                            │
└──────┴────────────────────────────────────────────┘
```

```tsx
// grid: sidebar 56px | content 1fr
// rows: topbar 48px | content 1fr
// Sidebar spans full height. Topbar spans content column only.
```

The `<Outlet />` renders either a `<PageShell>` (standard) or a `<FullbleedShell>` (ticker/options).

### 4b. `page-shell.tsx` — Standard Page Layout

Used by: Dashboard, Screener, Macro, Compare, Signals.

```tsx
interface PageShellProps {
  children: React.ReactNode;
  header?: React.ReactNode;    // PageHeader component
  stickyHeader?: React.ReactNode; // Sticky element below header (e.g., pulse strip)
}
```

Structure:
```
┌─ stickyHeader (if provided) ─── sticky top ─────────┐
├──────────────────────────────────────────────────────┤
│  header (PageHeader)                                  │
│                                                      │
│  ┌─ Section ──────────────────────────────────────┐  │
│  │  content                                       │  │
│  └────────────────────────────────────────────────┘  │
│                    gap-section (32px)                  │
│  ┌─ Section ──────────────────────────────────────┐  │
│  │  content                                       │  │
│  └────────────────────────────────────────────────┘  │
│                                                      │
│  (scrollable)                                        │
└──────────────────────────────────────────────────────┘
```

Padding: `px-6 py-5` (24px horizontal, 20px vertical).

### 4c. `fullbleed-shell.tsx` — Full-Bleed Page Layout

Used by: Ticker, Options.

```tsx
interface FullbleedShellProps {
  toolbar: React.ReactNode;
  children: React.ReactNode;
}
```

Structure:
```
┌─ Toolbar (sticky, full-width, no padding) ───────────┐
├──────────────────────────────────────────────────────┤
│                                                      │
│  Content (fills remaining viewport, no padding)       │
│                                                      │
└──────────────────────────────────────────────────────┘
```

No `margin: -24px` hack. The shell itself has no padding.

### 4d. `page-header.tsx` — Standardized Page Header

```
┌─────────────────────────────────────────────────────────────┐
│  [Icon]  TITLE  ·  subtitle                  [Right Slot]   │
└─────────────────────────────────────────────────────────────┘
```

Props: `icon?`, `title`, `subtitle?`, `children` (right slot for controls/tabs).

Every standard page uses this. Replaces:
- Screener's `<h1>` + count
- Macro's `<h1>`
- Compare's `<h1>` + period selector
- Signals' highlighted `<h1>` card (bad pattern — killed)
- Dashboard's missing header

### 4e. `section.tsx` — Named Content Section

```tsx
interface SectionProps {
  title?: string;          // Optional section label (uppercase, muted)
  children: React.ReactNode;
  columns?: 1 | 2 | 3 | '1-2' | 'auto'; // Grid layout shorthand
  gap?: 'tight' | 'standard';            // 8px or 12px
  className?: string;
}
```

Usage:
```tsx
<Section title="SECTOR PERFORMANCE · 1W" columns={2}>
  <SectorTiles data={sectors} />
  <MomentumChart data={momentum} />
</Section>
```

This enforces consistent section labels, grid layouts, and spacing across all pages.

### 4f. `sidebar.tsx` — Grouped Navigation

```
┌──────┐
│  Ⓐ   │  Logo
│──────│
│  ⌘K  │  Command palette trigger
│══════│  ── MARKETS ──
│  □   │  Dashboard
│  ☰   │  Screener
│══════│  ── ANALYSIS ──
│  📈  │  Ticker (hidden — entered via search)
│  ◇   │  Options
│  ⚖   │  Compare
│══════│  ── MACRO ──
│  ▊   │  Macro
│  ⚡  │  Signals
│      │
│      │  (spacer)
│  ⚙   │  Settings (bottom-pinned) — future
└──────┘
```

Changes from current:
- **Remove** the duplicate ticker search button (⌘K replaces it)
- **Add** section dividers (thin `<Separator />` with hover-revealed group labels)
- **Add** tooltips on hover (shadcn `Tooltip`) showing name + shortcut
- **Bottom-pin** a settings/preferences area
- All icons from `lucide-react` instead of raw SVG path data

### 4g. Spacing Hierarchy

| Level | Tailwind Class | Pixels | Usage |
|---|---|---|---|
| Tight | `gap-2` | 8px | Items within a card, metric cards in a row |
| Standard | `gap-3` | 12px | Cards within a section |
| Section | `gap-8` | 32px | Between major sections on a page |
| Page padding | `p-6` | 24px | Standard page shell |

### Deliverables
- [ ] `app-shell.tsx` — root grid with sidebar + topbar + outlet
- [ ] `page-shell.tsx` — standard padded page with sticky header support
- [ ] `fullbleed-shell.tsx` — toolbar + full-bleed content
- [ ] `page-header.tsx` — universal page header
- [ ] `section.tsx` — named section with grid variants
- [ ] `sidebar.tsx` — grouped nav with tooltips and ⌘K trigger
- [ ] `topbar.tsx` — simplified (search removed — ⌘K replaces it)
- [ ] Negative margin hack eliminated

---

## 8. Phase 5 — Chart System

**Goal**: Replace the 8+ bespoke D3 chart components with Recharts for standard charts, keep D3 only for truly custom visualizations.

### What Moves to Recharts

| Current (D3, inline) | New (Recharts) | Why |
|---|---|---|
| `D3Line` (Options) | `<LineChart>` | Standard single/multi-line — Recharts does this perfectly |
| `D3DualLine` (Options) | `<DualAxisChart>` | Two series, shared X-axis — Recharts `ComposedChart` |
| `D3Bars` (Options P/C) | `<BarChart>` | Simple bar chart with threshold line |
| `MultiLineChart` (Macro) | `<LineChart>` | Same component, different data |
| `SpreadChart` (Macro) | `<AreaChart>` | Recharts supports positive/negative area fill |
| `YieldCurveChart` (Macro) | `<BarChart>` | Gradient-colored bars |
| `OIWallsChart` (Options) | `<BarChart>` grouped | Paired call/put OI bars |
| `PerformanceChart` (Compare) | `<LineChart>` multi-series | Indexed to base 100 |

### What Stays as D3

| Component | Why |
|---|---|
| `TreemapHeatmap` | `d3.treemap()` squarify layout is irreplaceable. No React chart lib does this well. |
| `IVSurfaceHeatmap` | 2D grid heatmap with color scale — too custom for Recharts |
| `GEXChart` | Dual-sided positive/negative bar centered on zero — doable in Recharts but the current D3 version is fine |

### What Stays as Raw SVG

| Component | Why |
|---|---|
| `Sparkline` | 50-line SVG polyline. No library needed for something this simple. |

### `chart-container.tsx` — Universal Wrapper

Every chart gets wrapped in this:

```tsx
interface ChartContainerProps {
  title?: string;
  subtitle?: string;
  height: number;
  isLoading?: boolean;
  isEmpty?: boolean;
  children: React.ReactNode;
}
```

Features:
- Section label (title)
- Skeleton placeholder when loading
- Empty state when no data
- Consistent padding and border radius
- ResizeObserver for responsive width

### Recharts Theme

Configure Recharts to use Argus tokens globally:

```tsx
// Shared chart defaults
const CHART_THEME = {
  grid: { stroke: 'var(--color-border-subtle)', strokeWidth: 0.5 },
  axis: {
    tick: { fill: 'var(--color-text-muted)', fontSize: 9, fontFamily: 'var(--font-mono)' },
    line: { stroke: 'var(--color-border-subtle)' },
  },
  tooltip: {
    bg: 'var(--color-surface-tertiary)',
    border: 'var(--color-border-default)',
    text: 'var(--color-text-primary)',
  },
};
```

### Recharts Advantages Over Current D3

1. **Built-in tooltips** — hover any chart point and see the value. Currently zero charts have tooltips.
2. **Built-in legends** — declarative, positioned automatically.
3. **Responsive** — `<ResponsiveContainer>` handles resize. No manual ResizeObserver.
4. **Animations** — smooth enter transitions for free.
5. **Accessibility** — ARIA attributes on chart elements.
6. **Less code** — a 60-line D3 chart becomes 15 lines of JSX.

### Deliverables
- [ ] `chart-container.tsx` — wrapper with loading/empty states
- [ ] `line-chart.tsx` — replaces `D3Line`, `D3DualLine`, `MultiLineChart`, `PerformanceChart`
- [ ] `bar-chart.tsx` — replaces `D3Bars`, `YieldCurveChart`, `OIWallsChart`
- [ ] `dual-axis-chart.tsx` — for HV vs IV overlay
- [ ] `spread-chart.tsx` — for 2s10s spread
- [ ] `momentum-chart.tsx` — positive/negative bars
- [ ] Existing D3 components (`TreemapHeatmap`, `IVSurfaceHeatmap`, `GEXChart`) refactored to use Tailwind for container styling, D3 for SVG internals only
- [ ] All charts have hover tooltips
- [ ] No hardcoded hex colors in any chart — all via CSS variables

---

## 9. Phase 6 — Page Rewrites

**Goal**: Rewrite all 7 pages using the new component library, hooks, and layout system. Each page becomes a thin composition layer.

### Rewrite Order (dependency-driven)

```
1. Dashboard      — exercises most shared components
2. Screener       — exercises DataTable
3. Ticker         — exercises FullbleedShell + lightweight-charts
4. Options        — exercises tabs + most chart types
5. Macro          — exercises LineChart small multiples
6. Compare        — exercises ticker pills + multi-line chart
7. Signals        — exercises DataTable + requires SDK method additions
```

### Per-Page Breakdown

#### 6a. Dashboard (`pages/dashboard/`)

Split into 6 focused sub-components (currently one 408-line file):

| File | Responsibility | Key Components Used |
|---|---|---|
| `page.tsx` | Composition + `useDashboardData()` | `PageShell`, `Section` |
| `market-pulse.tsx` | Index strip (sticky) | `MetricCard`, `Sparkline`, `ChangeBadge` |
| `treemap-section.tsx` | Treemap + legend | `TreemapHeatmap` (D3), `ChartContainer` |
| `sector-momentum.tsx` | 2-col grid | `SectorTag`, `MomentumChart` |
| `derivatives-strip.tsx` | IV + P/C + GEX | `MetricCard`, `BarChart`, `GEXChart` |
| `movers-section.tsx` | 3-col movers | `MoverRow`, `Card` |
| `watchlist-section.tsx` | Editable grid | `useWatchlist`, `TickerPill`, `Sparkline`, `Command` (for add) |

Layout changes:
- Market pulse strip: `sticky top-0 z-10`
- Sections use `gap-8` (32px) between major blocks
- Derivatives row: `grid-cols-3` with `1fr` units (no hardcoded px)

#### 6b. Screener (`pages/screener/`)

Simplest rewrite — it's already clean.

- Use `PageShell` + `PageHeader` (title + count + filter slot)
- Sector pills → shadcn `ToggleGroup`
- Search input → shadcn `Input`
- Table → `DataTable` with heat-cell rendering for changePct column
- Sort state managed by `nuqs` (URL params) so sort persists on navigation

#### 6c. Ticker (`pages/ticker/`)

Split into 5 files (currently one 503-line file):

| File | Responsibility |
|---|---|
| `page.tsx` | `FullbleedShell` + toolbar + tab routing |
| `chart-tab.tsx` | `lightweight-charts` candlestick (keep current logic, restyle controls with Tailwind) |
| `company-tab.tsx` | Composition of hero + stats + tables |
| `hero-metrics.tsx` | 6 `MetricCard`s in a responsive grid |
| `financials-table.tsx` | `DataTable` with QoQ coloring + row sparklines |
| `dividends-splits.tsx` | Two `DataTable`s |

Layout changes:
- No more `margin: -24px` hack — `FullbleedShell` handles it
- Company tab: hero metrics row sticky on scroll
- Interval buttons → shadcn `ToggleGroup`
- Overlay buttons → shadcn `ToggleGroup` with colored active states
- Chart/Company tabs → shadcn `Tabs`

#### 6d. Options (`pages/options/`)

Split into 3 tab files (currently one 613-line file):

| File | Responsibility |
|---|---|
| `page.tsx` | `FullbleedShell` + toolbar + shadcn `Tabs` |
| `analytics-tab.tsx` | Hero metrics + all chart sections |
| `flow-tab.tsx` | Two `DataTable`s (unusual activity + vol > OI) |
| `chain-tab.tsx` | Expiration selector + options chain grid |

Chart replacements:
- `D3Line` → `<LineChart>` (IV history)
- `D3DualLine` → `<DualAxisChart>` (skew, HV vs IV)
- `D3Bars` → `<BarChart>` (P/C ratio)
- `OIWallsChart` → `<BarChart>` grouped
- `IVSurfaceHeatmap` → keep D3 (restyle container)
- `GEXChart` → keep D3

#### 6e. Macro (`pages/macro/`)

- Use `PageShell` + `PageHeader`
- Yield curve → `<BarChart>` with gradient colors
- Multi-line → `<LineChart>` multi-series
- Spread → `<AreaChart>` with dual fill
- Small multiples → `Section columns={3}` with `MetricCard` headers + `<LineChart>` each

#### 6f. Compare (`pages/compare/`)

- Use `PageShell` + `PageHeader` (period selector in right slot)
- Ticker bar → row of `<TickerPill onRemove={}>`s + `<Command>` for add
- Performance chart → `<LineChart>` multi-series (Recharts handles this cleanly)
- Correlation heatmap → keep D3 (2D grid is too custom)
- Returns table → `<DataTable>`

#### 6g. Signals (`pages/signals/`)

**Prerequisite**: Move the 3 raw SQL queries out of the renderer into `@dataplat/sdk`:
- `sdk.get52WeekHighs()` → new SDK method
- `sdk.get52WeekLows()` → new SDK method
- `sdk.getDividendChanges()` → new SDK method

Then:
- Use `PageShell` + `PageHeader`
- 52W highs/lows → two `Card`s with `MoverRow` lists
- Dividend changes → `DataTable` with conditional row coloring

### Deliverables
- [ ] All 7 pages rewritten
- [ ] No page file exceeds 200 lines
- [ ] Every page uses `PageShell` or `FullbleedShell`
- [ ] Every page uses TanStack Query hooks (no raw `useEffect` fetches)
- [ ] All shadcn primitives used where applicable (Tabs, ToggleGroup, etc.)
- [ ] SignalsPage no longer uses `rawQuery()` — SDK methods added

---

## 10. Phase 7 — Navigation & Power Features

**Goal**: Add the UX features that make this feel like a professional tool.

### 7a. Command Palette (`⌘K`)

Built on `cmdk` (which shadcn wraps as `Command`).

Features:
- **Ticker search**: Type `AAPL` → navigate to `/ticker/AAPL`
- **Page navigation**: Type `screener` → navigate to `/screener`
- **Quick actions**: `compare AAPL MSFT` → navigate to Compare with those tickers
- **Recent tickers**: Show last 10 viewed tickers at the top
- **Keyboard-only**: Arrow keys to select, Enter to navigate, Esc to close

Triggered by:
- `⌘K` / `Ctrl+K` global shortcut
- Click the search area in the sidebar
- Click the search area in the topbar (replaces current search input)

This **replaces both** the Sidebar ticker search button AND the Topbar search input with one unified experience.

### 7b. Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `⌘K` | Open command palette |
| `⌘1`–`⌘6` | Navigate to page by position |
| `Esc` | Close any dialog/sheet/command palette |
| `←` / `→` | Switch tabs (on Ticker, Options pages) |
| `R` | Refresh current page data |

Implemented via `use-keyboard.ts` hook.

### 7c. Topbar Simplification

Current topbar has: macOS spacer + full search input with dropdown + connection status.

New topbar:
```
┌─────────────────────────────────────────────────────────────────────┐
│  (macOS traffic light spacer)  │  ⌘K Search...  │  (spacer)  │ 🟢 │
└─────────────────────────────────────────────────────────────────────┘
```

- The search area is a **clickable trigger** that opens the command palette (not an inline input)
- Connection status: green dot + "Connected" or red dot + "Disconnected"
- Much simpler — ~40 lines instead of 120

### Deliverables
- [ ] Command palette working with ticker search + page nav + recent tickers
- [ ] `⌘K` opens it from anywhere
- [ ] Keyboard shortcuts for page navigation
- [ ] Topbar simplified to command palette trigger + connection dot
- [ ] Old Sidebar ticker search removed
- [ ] Old Topbar inline search removed

---

## 11. Phase 8 — Polish & Motion

**Goal**: Add the finishing touches that separate "functional" from "professional."

### 8a. Page Transitions (Framer Motion)

```tsx
// In app.tsx — wrap <Outlet /> with AnimatePresence
<AnimatePresence mode="wait">
  <motion.div
    key={location.pathname}
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    exit={{ opacity: 0, y: -4 }}
    transition={{ duration: 0.15, ease: 'easeOut' }}
  >
    <Outlet />
  </motion.div>
</AnimatePresence>
```

Subtle fade + upward slide. 150ms. Not showy.

### 8b. Skeleton Loading

Replace all `pulse-bar` shimmers with shadcn `<Skeleton>` components that match the actual layout:

```tsx
// Dashboard loading state
<Section columns={3}>
  <Skeleton className="h-24 rounded-xl" />
  <Skeleton className="h-24 rounded-xl" />
  <Skeleton className="h-24 rounded-xl" />
</Section>
```

Each page has a loading skeleton that mirrors the final layout shape (not generic bars).

### 8c. Toast Notifications (Sonner)

- API errors: `toast.error("Failed to load options data")`
- Watchlist actions: `toast.success("AAPL added to watchlist")`
- Connection changes: `toast.warning("Connection lost")` / `toast.success("Reconnected")`

### 8d. Timestamp Headers

Every data section shows when it was last fetched:

```
SECTOR PERFORMANCE · 1W · Updated 3:45 PM ET
```

Derived from TanStack Query's `dataUpdatedAt`.

### 8e. Number Animations

Use `framer-motion`'s `useMotionValue` + `useTransform` to animate metric card values when they change (e.g., on refetch). Subtle 300ms count-up.

### Deliverables
- [ ] Page transitions working (fade + slide)
- [ ] Every page has a layout-matching skeleton loader
- [ ] Toast notifications for errors, watchlist actions, connection changes
- [ ] Timestamps on data sections
- [ ] Metric card number animations on value change

---

## 12. Migration Strategy

### Approach: Page-by-Page Replacement (Not Big Bang)

The app stays working at every step. We don't rewrite everything and flip a switch.

```
Week 1: Phase 0 + Phase 1
         Install deps, configure Tailwind, set up shadcn, build globals.css.
         Both old CSS and Tailwind coexist temporarily.

Week 2: Phase 2 + Phase 3
         Build shared components + all TanStack Query hooks.
         Components are tested in isolation (not wired to pages yet).

Week 3: Phase 4
         Build layout shells (AppShell, PageShell, FullbleedShell, Sidebar, Topbar).
         Wire old pages into new shells. Pages look mostly the same but now
         have consistent layout structure.

Week 4: Phase 5
         Build Recharts wrappers. Refactor D3 chart containers.
         Charts work standalone — not yet wired to pages.

Week 5-6: Phase 6
           Rewrite pages one at a time: Dashboard → Screener → Ticker → Options →
           Macro → Compare → Signals.
           Each page rewrite:
           1. Create new page files in pages/{name}/
           2. Update route in app.tsx to point to new page
           3. Delete old page file + CSS file
           4. Verify: npm run typecheck + visual check

Week 7: Phase 7
         Command palette, keyboard shortcuts, topbar simplification.

Week 8: Phase 8
         Polish pass: transitions, skeletons, toasts, timestamps, animations.

Post: Delete all old CSS files, remove unused deps, final cleanup.
```

### Coexistence During Migration

During weeks 1–4, old CSS files and Tailwind coexist. This is fine because:
- Old CSS files use class names (`.dashboard`, `.opt-toolbar`, etc.)
- Tailwind uses utility classes (`bg-surface-secondary`, `text-text-primary`)
- No conflicts — different class name spaces

Once a page is rewritten and its old file deleted, its CSS file is also deleted.

---

## 13. Files to Delete

After all pages are rewritten, these files get deleted:

### CSS Files (all 9)
```
src/index.css                          → replaced by src/globals.css
src/pages/DashboardPage.css            → Tailwind
src/pages/TickerPage.css               → Tailwind
src/pages/OptionsPage.css              → Tailwind
src/pages/ScreenerPage.css             → Tailwind
src/pages/MacroPage.css                → Tailwind
src/pages/ComparePage.css              → Tailwind
src/pages/SignalsPage.css              → Tailwind
src/components/layout/Topbar.css       → Tailwind
```

### Old Page Files (replaced by page directories)
```
src/pages/DashboardPage.tsx            → src/pages/dashboard/page.tsx + sub-components
src/pages/TickerPage.tsx               → src/pages/ticker/page.tsx + sub-components
src/pages/OptionsPage.tsx              → src/pages/options/page.tsx + sub-components
src/pages/ScreenerPage.tsx             → src/pages/screener/page.tsx
src/pages/MacroPage.tsx                → src/pages/macro/page.tsx
src/pages/ComparePage.tsx              → src/pages/compare/page.tsx
src/pages/SignalsPage.tsx              → src/pages/signals/page.tsx
```

### Old Layout Files (replaced)
```
src/components/layout/AppShell.tsx     → src/components/layout/app-shell.tsx
src/components/layout/Sidebar.tsx      → src/components/layout/sidebar.tsx
src/components/layout/Topbar.tsx       → src/components/layout/topbar.tsx
```

### Old Chart Files (replaced or refactored)
```
src/components/charts/GEXChart.tsx     → src/components/charts/gex-chart.tsx (refactored)
src/components/charts/MomentumChart.tsx→ src/components/charts/momentum-chart.tsx (Recharts)
src/components/charts/Sparkline.tsx    → src/components/charts/sparkline.tsx (refactored)
src/components/charts/TreemapHeatmap.tsx→ src/components/charts/treemap-heatmap.tsx (refactored)
```

**Total deleted**: ~5,400 lines of TSX + ~1,950 lines of CSS = ~7,350 lines removed.

---

## 14. Dependency Changelist

### Add to `dependencies`
```json
{
  "tailwindcss": "^4.1.0",
  "@tailwindcss/vite": "^4.1.0",
  "tailwind-merge": "^3.0.0",
  "clsx": "^2.1.0",
  "class-variance-authority": "^0.7.0",
  "@tanstack/react-query": "^5.70.0",
  "@tanstack/react-table": "^8.21.0",
  "cmdk": "^1.1.0",
  "sonner": "^2.0.0",
  "framer-motion": "^12.6.0",
  "recharts": "^2.15.0",
  "nuqs": "^2.4.0",
  "@radix-ui/react-slot": "^1.1.0",
  "@radix-ui/react-tooltip": "^1.1.0",
  "@radix-ui/react-popover": "^1.1.0",
  "@radix-ui/react-dialog": "^1.1.0",
  "@radix-ui/react-dropdown-menu": "^2.1.0",
  "@radix-ui/react-tabs": "^1.1.0",
  "@radix-ui/react-toggle-group": "^1.1.0",
  "@radix-ui/react-scroll-area": "^1.2.0",
  "@radix-ui/react-separator": "^1.1.0"
}
```

### Remove from `dependencies`
```
(none — all current deps are still needed)
```

### Net dependency change
- **+18** new packages (most are Radix UI primitives that shadcn requires)
- **+0** removed
- Bundle impact: Recharts (~45KB gzipped), Framer Motion (~30KB gzipped), Radix primitives (~20KB total). Offset by removing 1,950 lines of CSS.

---

## 15. Risk & Open Questions

### Risks

| Risk | Mitigation |
|---|---|
| Tailwind v4 is new — fewer community examples | v4 is stable since March 2025. CSS-first config is simpler, not harder. |
| Recharts may not match D3 chart fidelity | Keep D3 for the 3 custom charts. Recharts handles 80% of charts better (tooltips, legends, responsive). |
| shadcn version churn | Pin versions. shadcn is copy-pasted into the project — we own the code. |
| React 19 compatibility | All selected libraries (TanStack, Framer Motion, Recharts, Radix) support React 19. |
| Migration breaks existing pages | Page-by-page replacement. Old and new coexist. Rollback = revert one page. |
| `@dataplat/sdk` needs new methods for Signals | Must add `get52WeekHighs()`, `get52WeekLows()`, `getDividendChanges()` before rewriting Signals. |

### Open Questions

1. **Should we add TanStack Router instead of keeping React Router?**
   → Recommendation: No. React Router v7 works fine. Switching routers adds risk for minimal gain. Revisit when we need type-safe routes or file-based routing.

2. **Should we add Zustand or Jotai for global state?**
   → Recommendation: Not yet. TanStack Query handles server state. `useWatchlist` uses localStorage. `useConnectionStatus` uses Query. If we later need client-only global state (e.g., layout preferences, panel sizes), add Zustand then.

3. **Should we add Storybook for component development?**
   → Recommendation: Not in this refactor. Too much overhead for a team of 1–2. Build a `/dev` scratch route instead for visual testing.

4. **Dark mode toggle?**
   → The token system supports it (swap CSS variables). Not in scope for this refactor but trivially addable later by wrapping tokens in a `.dark` / `.light` class.

---

## Summary

| Metric | Before | After |
|---|---|---|
| CSS files | 9 (1,946 lines) | 1 (~80 lines, tokens only) |
| Largest page file | 613 lines | <200 lines |
| Inline sub-components | ~25 (scattered across pages) | 0 (all extracted) |
| Data fetching pattern | `useState` + `useEffect` (14 instances) | TanStack Query hooks (13 hooks, cached) |
| Shared UI components | 0 | ~15 (data/ + chart/) |
| Custom hooks | 0 | 13 |
| Charts with tooltips | 0 | All of them |
| Page header patterns | 4 different | 1 universal |
| Grid systems | 7 different | 4 named layouts |
| Spacing tiers | 1 (12px everywhere) | 3 (tight/standard/section) |
| Command palette | None | ⌘K with ticker search + page nav |
| Loading states | Generic pulse bars | Layout-matching skeletons |
| Error handling | `console.error` | Toasts + inline error states |
| Page transitions | None | Fade + slide (150ms) |
| Navigation search | 2 duplicates (sidebar + topbar) | 1 unified command palette |
