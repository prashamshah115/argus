/**
 * Unified chart theme — single source of truth for all chart styling values.
 *
 * Recharts and D3 components cannot read CSS variables (SVG context), so all
 * resolved hex values live here. Update this file when design tokens change in
 * `globals.css`.
 *
 * Extends `RECHARTS_THEME` in `constants.ts` with the full consolidated surface,
 * semantic, tooltip, cursor, and series values needed across every chart component.
 */
import { RECHARTS_THEME, CHART_COLORS } from './constants';

export const CHART_THEME = {
  /**
   * Resolved hex for surface tokens — use in D3/SVG contexts that cannot read
   * CSS variables. Values must stay in sync with the `@theme` block in `globals.css`.
   */
  surface: {
    primary: '#0a0b0e',       // --color-surface-primary
    secondary: '#111318',     // --color-surface-secondary
    tertiary: '#181b22',      // --color-surface-tertiary
    hover: '#1e2230',         // --color-surface-hover
    borderDefault: '#252a36', // --color-border-default
    borderSubtle: '#1c2028',  // --color-border-subtle
    textPrimary: '#e8eaf0',   // --color-text-primary
    textSecondary: '#8b90a0', // --color-text-secondary
    textMuted: '#7b8194',     // --color-text-muted
    accent: '#5b8cff',        // --color-accent
  },

  /**
   * Semantic directional colors.
   * positive/negative = canonical up/down (--color-positive / --color-negative).
   * momentumUp/Down = deeper shades for bar fills (--momentum-up / --momentum-down).
   */
  semantic: {
    positive: '#34d399',     // --color-positive  (green)
    negative: '#f87171',     // --color-negative  (red)
    warning: '#fbbf24',      // --color-warning   (amber)
    momentumUp: '#10b981',   // --momentum-up     (deeper green for bars)
    momentumDown: '#ef4444', // --momentum-down   (deeper red for bars)
  },

  /**
   * Heatmap 7-stop color scale: strong negative → neutral → strong positive.
   * Matches `--color-heat-*` tokens in globals.css.
   */
  heat: {
    negStrong: '#dc2626', // --color-heat-neg-strong
    neg: '#ef4444',       // --color-heat-neg
    negLight: '#f87171',  // --color-heat-neg-light
    neutral: '#374151',   // --color-heat-neutral
    posLight: '#34d399',  // --color-heat-pos-light
    pos: '#10b981',       // --color-heat-pos
    posStrong: '#059669', // --color-heat-pos-strong
  },

  /**
   * Tooltip styling — pass `contentStyle` to Recharts `<Tooltip contentStyle={...} />`
   * and `labelStyle` to `<Tooltip labelStyle={...} />`.
   *
   * Replaces the four identical `tooltipStyle` constants that were duplicated across
   * momentum-chart, bar-chart, line-chart, and spread-chart.
   */
  tooltip: {
    contentStyle: {
      backgroundColor: '#1e2230',  // surface-hover
      border: '1px solid #353b4a', // tooltip-specific border (slightly lighter than --border)
      borderRadius: '8px',
      fontSize: '12px',
      fontFamily: "'JetBrains Mono', monospace",
      color: '#e8eaf0',            // text-primary
      padding: '8px 12px',
      boxShadow: 'none',
    },
    labelStyle: {
      color: '#8b90a0',            // text-secondary
      marginBottom: 4,
    },
  },

  /**
   * Recharts cursor overlays (the hover highlight / crosshair).
   */
  cursor: {
    /** Semi-transparent fill for bar chart hover */
    bar: { fill: 'rgba(255,255,255,0.06)' },
    /** Dashed accent-colored vertical rule for line / area / spread charts */
    line: { stroke: '#5b8cff', strokeWidth: 1, strokeDasharray: '4 3' },
    /** Very subtle fill for momentum bar chart hover */
    momentum: { fill: 'rgba(255,255,255,0.03)' },
  },

  /**
   * Font-family strings for D3 `.attr('font-family', ...)` calls.
   * SVG elements cannot inherit font-family from CSS, so these must be explicit.
   */
  fonts: {
    mono: "'JetBrains Mono', monospace",
    sans: "'DM Sans', sans-serif",
  },

  /** Axis tick + line styles — re-exported from RECHARTS_THEME for co-location */
  axis: RECHARTS_THEME.axis,

  /** Grid line styles — re-exported from RECHARTS_THEME for co-location */
  grid: RECHARTS_THEME.grid,

  /**
   * Chart series palette — chart-1 through chart-8.
   * Re-exports CHART_COLORS for co-location with the rest of the theme.
   * When using a computed index, use `!` consistent with the codebase pattern:
   *   `CHART_THEME.series[i % CHART_THEME.series.length]!`
   */
  series: CHART_COLORS,
} as const;
