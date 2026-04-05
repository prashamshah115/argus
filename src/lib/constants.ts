/** Default index tickers for the market pulse strip */
export const INDEX_TICKERS = ['SPY', 'QQQ', 'DIA', 'IWM'] as const;

/** Default watchlist tickers (new users) */
export const DEFAULT_WATCHLIST = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META'] as const;

/** localStorage key for watchlist */
export const WATCHLIST_KEY = 'argus:watchlist';

/** Chart color palette — resolved hex values for D3/Recharts (CSS vars don't work in SVG) */
export const CHART_COLORS = [
  '#5b8cff', // chart-1 blue
  '#a78bfa', // chart-2 purple
  '#34d399', // chart-3 emerald
  '#fbbf24', // chart-4 amber
  '#f87171', // chart-5 red
  '#fb923c', // chart-6 orange
  '#38bdf8', // chart-7 cyan
  '#e879f9', // chart-8 pink
] as const;

/** Sector → color mapping for identity colors */
export const SECTOR_COLORS: Record<string, { color: string; dim: string }> = {
  'Tech & Electronics': { color: '#5b8cff', dim: 'rgba(91, 140, 255, 0.15)' },
  'Financials': { color: '#a78bfa', dim: 'rgba(167, 139, 250, 0.15)' },
  'Software & Services': { color: '#e879f9', dim: 'rgba(232, 121, 249, 0.15)' },
  'Energy': { color: '#fb923c', dim: 'rgba(251, 146, 60, 0.15)' },
  'Pharma': { color: '#34d399', dim: 'rgba(52, 211, 153, 0.15)' },
  'Retail': { color: '#fbbf24', dim: 'rgba(251, 191, 36, 0.15)' },
  'Telecom & Utilities': { color: '#38bdf8', dim: 'rgba(56, 189, 248, 0.15)' },
  'Food & Beverage': { color: '#f97316', dim: 'rgba(251, 146, 60, 0.15)' },
  'Other': { color: '#6b7280', dim: 'rgba(107, 114, 128, 0.12)' },
};

/** Recharts shared theme constants */
export const RECHARTS_THEME = {
  grid: { stroke: '#1c2028', strokeWidth: 0.5, strokeDasharray: '' },
  axis: {
    tick: { fill: '#555b6e', fontSize: 9, fontFamily: "'JetBrains Mono', monospace" },
    line: { stroke: '#1c2028' },
  },
  tooltip: {
    bg: '#1e2230',
    border: '#353b4a',
    text: '#e8eaf0',
    label: '#8b90a0',
  },
  colors: {
    positive: '#34d399',
    negative: '#f87171',
    warning: '#fbbf24',
    accent: '#5b8cff',
  },
} as const;

/** Route paths */
export const ROUTES = {
  dashboard: '/',
  screener: '/screener',
  ticker: (t: string) => `/ticker/${t}`,
  options: (u?: string) => u ? `/options/${u}` : '/options',
  macro: '/macro',
  compare: '/compare',
  signals: '/signals',
} as const;

/** Navigation items for sidebar */
export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: 'LayoutDashboard', group: 'markets' },
  { path: '/screener', label: 'Screener', icon: 'TableProperties', group: 'markets' },
  { path: '/options/SPY', label: 'Options', icon: 'Layers', group: 'analysis' },
  { path: '/compare', label: 'Compare', icon: 'BarChart3', group: 'analysis' },
  { path: '/macro', label: 'Macro', icon: 'Globe', group: 'macro' },
  { path: '/signals', label: 'Signals', icon: 'Zap', group: 'macro' },
] as const;
