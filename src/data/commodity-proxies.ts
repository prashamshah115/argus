export type ProxyGroup = 'Metals' | 'Energy' | 'Agriculture' | 'Softs';

export interface ProxyBasket {
  /** Display name for the commodity (e.g., "Gold") */
  name: string;
  /** Equity ticker symbols that proxy the underlying commodity */
  equities: string[];
  /** Grouping for nav/filter UI */
  group: ProxyGroup;
  /** Short blurb explaining the linkage */
  rationale: string;
}

// Tickers verified present in ohlcv_daily_mv (universe check on 2026-05-01).
// If you add an equity, confirm it has data via:
//   SELECT count() FROM ohlcv_daily_mv WHERE ticker='X' AND day >= today() - 90
export const COMMODITY_EQUITY_PROXIES: Record<string, ProxyBasket> = {
  'GC=F': {
    name: 'Gold',
    equities: ['GLD', 'NEM', 'AEM', 'RGLD', 'WPM'],
    group: 'Metals',
    rationale: 'Gold ETF + senior miners + royalty companies; basket runs leveraged to spot.',
  },
  'SI=F': {
    name: 'Silver',
    equities: ['SLV', 'PAAS', 'AG', 'HL'],
    group: 'Metals',
    rationale: 'Silver ETF + primary silver miners; high beta to silver price.',
  },
  'HG=F': {
    name: 'Copper',
    equities: ['FCX', 'SCCO', 'TECK'],
    group: 'Metals',
    rationale: 'Major copper producers; sensitive to industrial demand cycle.',
  },
  'CL=F': {
    name: 'WTI Crude',
    equities: ['OXY', 'EOG', 'COP', 'VLO', 'MPC'],
    group: 'Energy',
    rationale: 'US-heavy independent producers + refiners; closely tied to WTI pricing.',
  },
  'BZ=F': {
    name: 'Brent Crude',
    equities: ['XOM', 'CVX', 'TTE'],
    group: 'Energy',
    rationale: 'Global integrated majors with Brent-priced international production.',
  },
  'NG=F': {
    name: 'Natural Gas',
    equities: ['EQT', 'AR', 'GLNG'],
    group: 'Energy',
    rationale: 'Pure-play US natural gas E&P + an LNG transporter.',
  },
  'ZC=F': {
    name: 'Corn',
    equities: ['ADM', 'BG', 'CF', 'NTR'],
    group: 'Agriculture',
    rationale: 'Agribusiness processors + fertilizer producers (corn-acreage demand).',
  },
  'ZW=F': {
    name: 'Wheat',
    equities: ['ADM', 'BG', 'CF', 'NTR'],
    group: 'Agriculture',
    rationale: 'Same processors and fertilizer names; wheat is an input/output mix.',
  },
  'KC=F': {
    name: 'Coffee',
    equities: ['SBUX', 'KDP'],
    group: 'Softs',
    rationale: 'Consumer-side coffee buyers; coffee is an input cost (inverse linkage).',
  },
};

export const PROXY_GROUPS: ProxyGroup[] = ['Metals', 'Energy', 'Agriculture', 'Softs'];

/** All commodity tickers that have proxy baskets defined. */
export const PROXY_COMMODITY_TICKERS = Object.keys(COMMODITY_EQUITY_PROXIES);

/** Flat list of every equity ticker referenced by any proxy basket (deduped). */
export const ALL_PROXY_EQUITIES = Array.from(
  new Set(Object.values(COMMODITY_EQUITY_PROXIES).flatMap((b) => b.equities)),
);
