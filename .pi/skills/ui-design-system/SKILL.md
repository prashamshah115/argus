---
name: ui-design-system
description: "MANDATORY for all frontend work. The Argus design system for a data-dense financial explorer: dark-mode layered surfaces, vibrant multi-color palette, DM Sans + JetBrains Mono + Fraunces typography, treemap heatmaps, momentum charts, sector-colored tiles. Load this skill BEFORE writing or modifying any frontend component."
metadata:
  author: eshaank
  version: "4.0.0"
---

# Argus Design System

> Operator-grade market intelligence terminal. Think Bloomberg dark ops, not startup SaaS.
> **Every line you write must follow these patterns.** No guessing.

---

## Design Tone

Argus is a **financial intelligence surface** — Bloomberg dark ops, not startup SaaS.

- **Color IS data.** 8-color chart palette, sector colors, heatmap gradients. Green/red for direction; blue/purple/amber/cyan/orange/pink for identity.
- **Numbers are the hero.** Prices, returns, volumes: large, bold, `font-mono`, color-coded.
- **Density over whitespace.** Cards `p-3` (12px). Fill the viewport. No max-width constraints.
- **No shadows.** Depth from surface tiers + colored borders/fills.
- **Stroke-only icons.** Lucide, `strokeWidth={1.8}`, 18px sidebar. Never filled.
- Radius: `rounded-lg` (8px) cards · `rounded-xl` (12px) panels · `rounded-sm` (4px) badges.

---

## Tailwind v4 — The Token System

The project uses **Tailwind v4** with `@import "tailwindcss"` + `@theme {}` in `globals.css`.  
All CSS variables have the `--color-` prefix. These auto-generate Tailwind utility classes.

```tsx
// ✅ Correct — use Tailwind utility classes
<div className="bg-surface-secondary text-text-primary border-border-subtle">

// ❌ Wrong — old v3 variable names don't exist
<div style={{ background: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>

// ✅ Exception: raw var() is correct only in third-party style props (e.g. sonner toastOptions.style)
style={{ background: 'var(--color-surface-tertiary)', color: 'var(--color-text-primary)' }}
```

**Opacity modifier syntax** (Tailwind v4 feature — use this constantly):
```tsx
className="text-positive/60"       // positive at 60% opacity
className="bg-chart-8/8"           // chart-8 at 8% (sidebar active bg)
className="focus:ring-accent/30"   // accent at 30% for focus ring
```

---

## Color Palette (`globals.css` `@theme {}`)

### Surfaces (4 tiers)
| CSS Variable | Hex | Tailwind Class | Use |
|---|---|---|---|
| `--color-surface-primary` | `#0a0b0e` | `bg-surface-primary` | App background, deepest layer |
| `--color-surface-secondary` | `#111318` | `bg-surface-secondary` | Cards, panels |
| `--color-surface-tertiary` | `#181b22` | `bg-surface-tertiary` | Nested elements, inputs |
| `--color-surface-hover` | `#1e2230` | `bg-surface-hover` | Hover states, tooltips |

### Borders
`--color-border-default` `#252a36` → `border-border-default` | `--color-border-subtle` `#1c2028` → `border-border-subtle`

### Text (3 tiers)
| CSS Variable | Tailwind Class | Use |
|---|---|---|
| `--color-text-primary` `#e8eaf0` | `text-text-primary` | Values, active labels |
| `--color-text-secondary` `#8b90a0` | `text-text-secondary` | Body default (body CSS) |
| `--color-text-muted` `#7b8194` | `text-text-muted` | Section labels, metadata |

### Semantic Colors
| Token | Hex | Classes |
|---|---|---|
| `--color-accent` | `#5b8cff` | `text-accent` · `bg-accent-glow` (oklch 8%) |
| `--color-positive` | `#34d399` | `text-positive` · `bg-positive-dim` (oklch 12%) |
| `--color-negative` | `#f87171` | `text-negative` · `bg-negative-dim` (oklch 12%) |
| `--color-warning` | `#fbbf24` | `text-warning` |

### Chart Palette (8 colors)
```
chart-1 #5b8cff  blue     chart-5 #f87171  red
chart-2 #a78bfa  purple   chart-6 #fb923c  orange
chart-3 #34d399  emerald  chart-7 #38bdf8  cyan
chart-4 #fbbf24  amber    chart-8 #e879f9  pink  ← sidebar active indicator
```
Classes: `text-chart-1` … `text-chart-8`, `bg-chart-8/8` (active bg)

**Heatmap** (7 stops, D3 `scaleLinear`): `heat-neg-strong` `#dc2626` → `heat-neg` → `heat-neg-light` → `heat-neutral` `#374151` → `heat-pos-light` → `heat-pos` → `heat-pos-strong` `#059669`

---

## Typography

| Role | Family | Tailwind |
|---|---|---|
| Body / UI | DM Sans | `font-sans` (default) |
| **Numbers** | JetBrains Mono | `font-mono` — **always** for prices, returns, volumes |
| Display / hero | Fraunces | `font-display` |

**Section label pattern** (pervasive — copy exactly):
```tsx
// Section titles: tracking-[0.08em] | Metric card labels: tracking-[0.06em]
<span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">LABEL</span>
```

---

## Layout Components

### `PageShell` (`@/components/layout/page-shell.tsx`)
`stickyHeader` → fixed top, `bg-surface-primary z-10`. `header` → inside scroll, `mb-6`. Children: `flex flex-col gap-8`, `overflow-y-auto px-6 py-5`.

### `Section` (`@/components/layout/section.tsx`)
```tsx
<Section title="MARKET BREADTH" columns={2} gap="tight" titleColor="#34d399">
  {cards}
</Section>
// columns: 1|2|3|'auto'  auto→repeat(auto-fit,minmax(320px,1fr))
// gap: 'tight'(gap-2) | 'standard'(gap-3, default) | titleColor overrides text-text-muted
```

### `MetricCard` (`@/components/data/metric-card.tsx`)
```tsx
// Card: rounded-lg border-border-subtle bg-surface-secondary p-3
<MetricCard label="IMPLIED VOL" value="24.3%" change={-1.2} trend={nums} size="md" accent="#5b8cff" />
// size: 'sm'=16px | 'md'=20px | 'lg'=28px
// value: font-mono font-semibold (600) — NOT font-medium
// change renders <ChangeBadge />; trend renders 60×24 sparkline
```

### `ChangeBadge` (`@/components/data/change-badge.tsx`)
```tsx
<ChangeBadge value={-1.82} format="percent" />
// positive → text-positive bg-positive-dim | negative → text-negative bg-negative-dim
// font-mono text-[11px] font-semibold rounded-sm px-1.5 py-0.5
```

**Semantic top-border** (movers/signals cards — 2px, intentional semantic identity):
```tsx
<Card className="border-t-2 border-t-positive" />  // gainers / 52-week highs
<Card className="border-t-2 border-t-negative" />  // losers / 52-week lows
<Card className="border-t-2 border-t-accent" />    // active / featured
```

---

## Chart Theming

**Always import `CHART_THEME`** from `@/lib/chart-theme` — Recharts/D3 run in SVG and cannot read CSS variables. `CHART_THEME` has resolved hex values synced to `globals.css @theme`.

Sub-objects: `.surface` · `.semantic` · `.heat` · `.tooltip` · `.cursor` · `.fonts` · `.axis` · `.grid` · `.series`

### LWC — Financial OHLCV/Candlestick (`lightweight-charts`)
Use for **price data only**. Recharts = analytics. D3 = treemaps/custom viz.
```tsx
import { createChart, ColorType } from 'lightweight-charts';
import { CHART_THEME } from '@/lib/chart-theme';
const chart = createChart(container, {
  layout: { background: { type: ColorType.Solid, color: CHART_THEME.surface.secondary },
    textColor: CHART_THEME.surface.textSecondary, fontFamily: CHART_THEME.fonts.mono, fontSize: 11 },
  grid: { vertLines: { color: CHART_THEME.surface.borderSubtle }, horzLines: { color: CHART_THEME.surface.borderSubtle } },
  crosshair: { vertLine: { color: CHART_THEME.surface.accent, width: 1, style: 2, labelBackgroundColor: CHART_THEME.surface.accent },
               horzLine: { color: CHART_THEME.surface.accent, width: 1, style: 2, labelBackgroundColor: CHART_THEME.surface.accent } },
  timeScale: { borderColor: CHART_THEME.surface.borderDefault },
  rightPriceScale: { borderColor: CHART_THEME.surface.borderDefault },
});
// Candles: upColor/wickUpColor=CHART_THEME.semantic.positive | downColor/wickDownColor=.semantic.negative
```

**Recharts**:
```tsx
<Tooltip contentStyle={CHART_THEME.tooltip.contentStyle} labelStyle={CHART_THEME.tooltip.labelStyle} />
<CartesianGrid {...CHART_THEME.grid} />
<XAxis tick={CHART_THEME.axis.tick} axisLine={CHART_THEME.axis.line} />
// Series: CHART_THEME.series[i % CHART_THEME.series.length]!
```

---

## SECTOR_COLORS — JS Lookup (not CSS selectors)

```tsx
import { SECTOR_COLORS } from '@/lib/constants';
const sc = SECTOR_COLORS[sector] ?? SECTOR_COLORS['Other']!;
// sc.color = solid hex (border, text) | sc.dim = rgba 0.15 inline string (not a CSS var)
<div style={{ background: sc.dim, borderLeftColor: sc.color }} />
```
**Sector name strings** (exact DB values): `'Tech & Electronics'` · `'Financials'` · `'Software & Services'` · `'Energy'` · `'Pharma'` · `'Retail'` · `'Telecom & Utilities'` · `'Food & Beverage'` · `'Other'`

---

## App Shell & Global Patterns

- **Shell grid**: `grid-cols-[56px_1fr] grid-rows-[48px_1fr]`
- **Sidebar active**: `border-r-2 border-chart-8 bg-chart-8/8 text-text-primary` — chart-8 pink (#e879f9), not accent
- **Scrollbars**: 5px wide, transparent track, `var(--color-border-default)` thumb — already in `globals.css`

**Table virtualization** — padding spacer rows (`<table>` doesn't support `position: relative`):
```tsx
{paddingTop > 0 && <tr><td colSpan={cols} style={{ height: paddingTop, padding: 0, border: 'none' }} /></tr>}
{virtualItems.map(vr => <tr key={vr.key}>{/* standard tr, no position style */}</tr>)}
{paddingBottom > 0 && <tr><td colSpan={cols} style={{ height: paddingBottom, padding: 0, border: 'none' }} /></tr>}
// @tanstack/react-virtual · estimateSize: () => 40 · overscan: 10
```

---

## Anti-Patterns — Never Do These

```tsx
// ❌ v3 variable names (don't exist): var(--bg-primary) var(--accent) var(--green) var(--chart-1)
// ❌ Inline style when Tailwind class exists: style={{ color: 'var(--color-accent)' }} → className="text-accent"
// ❌ font-medium (500) for metric values → font-semibold (600)
// ❌ CSS vars in SVG/Recharts/D3: stroke="var(--color-chart-1)" → CHART_THEME.series[0]
// ❌ --color-chart-*-dim variables (don't exist) → SECTOR_COLORS[sector].dim (inline rgba)
// ❌ CSS selector sector tiles: .sector-tile[data-sector="tech"] { ... } → SECTOR_COLORS JS lookup
// ❌ Card padding p-5+ → use p-3 (12px) or p-4 (16px)
// ❌ position:absolute on <tr> for virtualization → padding spacer row pattern
// ✅ border-t-2 IS allowed for semantic card identity (positive/negative/accent meaning only)
```
