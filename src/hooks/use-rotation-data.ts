import { useQuery } from '@tanstack/react-query';
import { getRotationData } from '@/lib/sdk';
import type { RotationReturn } from '@dataplat/sdk';

export const ROTATION_WINDOWS = [
  { label: '1w', days: 5 },
  { label: '1m', days: 21 },
  { label: '3m', days: 63 },
  { label: '6m', days: 126 },
  { label: '1y', days: 252 },
] as const;

export type WindowLabel = (typeof ROTATION_WINDOWS)[number]['label'];

// Canonical baskets — the page renders against these regardless of what's
// actually populated in ohlcv_daily_mv. Tickers absent from the response
// render as striped placeholders.

export const SECTOR_SPDRS: { ticker: string; name: string; gics: string }[] = [
  { ticker: 'XLY', name: 'Consumer Discretionary', gics: 'cyclical' },
  { ticker: 'XLP', name: 'Consumer Staples', gics: 'defensive' },
  { ticker: 'XLK', name: 'Technology', gics: 'cyclical' },
  { ticker: 'XLF', name: 'Financials', gics: 'cyclical' },
  { ticker: 'XLE', name: 'Energy', gics: 'cyclical' },
  { ticker: 'XLV', name: 'Health Care', gics: 'defensive' },
  { ticker: 'XLI', name: 'Industrials', gics: 'cyclical' },
  { ticker: 'XLU', name: 'Utilities', gics: 'defensive' },
  { ticker: 'XLB', name: 'Materials', gics: 'cyclical' },
  { ticker: 'XLRE', name: 'Real Estate', gics: 'defensive' },
  { ticker: 'XLC', name: 'Communication Services', gics: 'cyclical' },
];

export const CROSS_ASSETS: { ticker: string; name: string }[] = [
  { ticker: 'SPY', name: 'S&P 500' },
  { ticker: 'QQQ', name: 'Nasdaq-100' },
  { ticker: 'IWM', name: 'Russell 2000' },
  { ticker: 'HYG', name: 'High-Yield Credit' },
  { ticker: 'TLT', name: '20+yr Treasury' },
  { ticker: 'GLD', name: 'Gold' },
  { ticker: 'DBC', name: 'Commodities' },
  { ticker: 'UUP', name: 'US Dollar' },
];

export const STYLE_FACTORS: { ticker: string; name: string }[] = [
  { ticker: 'IVW', name: 'S&P 500 Growth' },
  { ticker: 'IVE', name: 'S&P 500 Value' },
  { ticker: 'MTUM', name: 'Momentum Factor' },
  { ticker: 'USMV', name: 'Min-Volatility Factor' },
];

const ALL_TICKERS = [
  ...SECTOR_SPDRS.map((s) => s.ticker),
  ...CROSS_ASSETS.map((c) => c.ticker),
  ...STYLE_FACTORS.map((f) => f.ticker),
];

export interface RiskRatio {
  label: string;
  numerator: string;
  denominator: string;
  spread: number | null;
  available: boolean;
  interpretation: 'risk-on' | 'risk-off';
}

export interface SectorRank {
  ticker: string;
  name: string;
  gics: string;
  avgExcess: number;        // mean excess return across all available windows
  rank: number;             // 1 = best
  windows: Map<WindowLabel, number>; // raw absolute returns (already keyed)
  trend: number[];          // 1w → 1y excess returns for sparkline
}

export interface StyleRatio {
  label: string;
  numerator: string;
  denominator: string;
  spreads: Partial<Record<WindowLabel, number>>; // each window's spread
  available: boolean;
}

export interface RotationData {
  raw: RotationReturn[];
  byTickerWindow: Map<string, Map<WindowLabel, number>>;
  endDayByTicker: Map<string, string>;
  startDayByTickerWindow: Map<string, Map<WindowLabel, string>>;
  missing: string[];
  available: string[];
  riskPulse: {
    score: number | null;
    ratios: RiskRatio[];
  };
  rrg: {
    points: { ticker: string; name: string; rsRatio: number; rsMomentum: number; gics: string; magnitude: number }[];
    missing: string[];
  };
  benchmarkReturns: Map<WindowLabel, number>;
  sectorRanks: SectorRank[];      // sorted best → worst by avgExcess
  leader: SectorRank | null;
  laggard: SectorRank | null;
  rotatingIn: SectorRank[];       // sectors with strong 1m + weak 3m (improving)
  rotatingOut: SectorRank[];      // sectors with weak 1m + strong 3m (weakening)
  styleRatios: StyleRatio[];      // IVW/IVE, MTUM/USMV
}

function indexReturns(rows: RotationReturn[]): {
  byTickerWindow: Map<string, Map<WindowLabel, number>>;
  startDayByTickerWindow: Map<string, Map<WindowLabel, string>>;
  endDayByTicker: Map<string, string>;
} {
  const byTickerWindow = new Map<string, Map<WindowLabel, number>>();
  const startDayByTickerWindow = new Map<string, Map<WindowLabel, string>>();
  const endDayByTicker = new Map<string, string>();
  for (const r of rows) {
    if (!byTickerWindow.has(r.ticker)) {
      byTickerWindow.set(r.ticker, new Map());
      startDayByTickerWindow.set(r.ticker, new Map());
    }
    byTickerWindow.get(r.ticker)!.set(r.windowLabel as WindowLabel, r.returnPct);
    startDayByTickerWindow.get(r.ticker)!.set(r.windowLabel as WindowLabel, r.startDay);
    endDayByTicker.set(r.ticker, r.endDay);
  }
  return { byTickerWindow, startDayByTickerWindow, endDayByTicker };
}

function buildRiskPulse(byTW: Map<string, Map<WindowLabel, number>>): {
  score: number | null;
  ratios: RiskRatio[];
} {
  // 3-month spread of canonical risk-on/off pairs. Positive spread points
  // toward "risk-on" interpretation (cyclical/credit/small-cap leadership).
  const W: WindowLabel = '3m';
  const ratios: RiskRatio[] = [
    { label: 'Credit appetite', numerator: 'HYG', denominator: 'TLT', spread: null, available: false, interpretation: 'risk-on' },
    { label: 'Small-cap leadership', numerator: 'IWM', denominator: 'SPY', spread: null, available: false, interpretation: 'risk-on' },
    { label: 'Cyclical / defensive', numerator: 'XLY', denominator: 'XLP', spread: null, available: false, interpretation: 'risk-on' },
    { label: 'Commodities / dollar', numerator: 'DBC', denominator: 'UUP', spread: null, available: false, interpretation: 'risk-on' },
    { label: 'Gold / equities', numerator: 'GLD', denominator: 'SPY', spread: null, available: false, interpretation: 'risk-off' },
  ];

  for (const r of ratios) {
    const a = byTW.get(r.numerator)?.get(W);
    const b = byTW.get(r.denominator)?.get(W);
    if (a != null && b != null) {
      r.spread = a - b;
      r.available = true;
    }
  }

  const present = ratios.filter((r) => r.available);
  if (present.length === 0) return { score: null, ratios };

  // Each available ratio contributes +1 toward "risk-on" if spread direction
  // matches its interpretation. Score is averaged to [-1, 1].
  const sum = present.reduce((acc, r) => {
    const sign = r.interpretation === 'risk-on' ? 1 : -1;
    return acc + Math.tanh((r.spread ?? 0) / 5) * sign;
  }, 0);
  return { score: sum / present.length, ratios };
}

function buildSectorRanks(
  byTW: Map<string, Map<WindowLabel, number>>,
  benchmark: Map<WindowLabel, number>,
): SectorRank[] {
  const rows: Omit<SectorRank, 'rank'>[] = SECTOR_SPDRS.flatMap((s) => {
    const tickerWindows = byTW.get(s.ticker);
    if (!tickerWindows) return [];

    const trend: number[] = [];
    let sum = 0;
    let n = 0;
    for (const w of ROTATION_WINDOWS) {
      const r = tickerWindows.get(w.label as WindowLabel);
      const b = benchmark.get(w.label as WindowLabel);
      const excess = r != null && b != null ? r - b : null;
      if (excess != null) {
        sum += excess;
        n += 1;
        trend.push(excess);
      } else {
        trend.push(0);
      }
    }
    if (n === 0) return [];
    return [{
      ticker: s.ticker,
      name: s.name,
      gics: s.gics,
      avgExcess: sum / n,
      windows: tickerWindows,
      trend,
    }];
  });

  rows.sort((a, b) => b.avgExcess - a.avgExcess);
  return rows.map((r, i) => ({ ...r, rank: i + 1 }));
}

function buildRotation(ranks: SectorRank[], byTW: Map<string, Map<WindowLabel, number>>, benchmark: Map<WindowLabel, number>) {
  // "Rotating in" = sector excess is rising (1m excess > 3m excess by a margin)
  // "Rotating out" = sector excess is falling (1m excess < 3m excess by a margin)
  // Both lists return at most 3 entries by absolute change magnitude.
  const benchmark1m = benchmark.get('1m') ?? 0;
  const benchmark3m = benchmark.get('3m') ?? 0;

  const withDelta = ranks
    .map((r) => {
      const r1 = byTW.get(r.ticker)?.get('1m');
      const r3 = byTW.get(r.ticker)?.get('3m');
      if (r1 == null || r3 == null) return null;
      const excess1m = r1 - benchmark1m;
      const excess3m = r3 - benchmark3m;
      return { ...r, momentumDelta: excess1m - excess3m };
    })
    .filter((r): r is SectorRank & { momentumDelta: number } => r !== null);

  const rotatingIn = [...withDelta]
    .filter((r) => r.momentumDelta > 1)
    .sort((a, b) => b.momentumDelta - a.momentumDelta)
    .slice(0, 3);

  const rotatingOut = [...withDelta]
    .filter((r) => r.momentumDelta < -1)
    .sort((a, b) => a.momentumDelta - b.momentumDelta)
    .slice(0, 3);

  return { rotatingIn, rotatingOut };
}

function buildStyleRatios(byTW: Map<string, Map<WindowLabel, number>>): StyleRatio[] {
  const pairs: { label: string; num: string; den: string }[] = [
    { label: 'Growth / Value', num: 'IVW', den: 'IVE' },
    { label: 'Momentum / Min-Vol', num: 'MTUM', den: 'USMV' },
  ];

  return pairs.map((p) => {
    const aMap = byTW.get(p.num);
    const bMap = byTW.get(p.den);
    const spreads: Partial<Record<WindowLabel, number>> = {};
    let any = false;
    for (const w of ROTATION_WINDOWS) {
      const a = aMap?.get(w.label as WindowLabel);
      const b = bMap?.get(w.label as WindowLabel);
      if (a != null && b != null) {
        spreads[w.label as WindowLabel] = a - b;
        any = true;
      }
    }
    return { label: p.label, numerator: p.num, denominator: p.den, spreads, available: any };
  });
}

function buildRRG(byTW: Map<string, Map<WindowLabel, number>>, benchmark: Map<WindowLabel, number>) {
  // Simplified RRG: x = (sector 3m return - SPY 3m return), y = (sector 1m
  // return - SPY 1m return). Z-scored across the populated sector set so the
  // four quadrants stay readable when only a handful of sectors have data.
  const benchmark3m = benchmark.get('3m');
  const benchmark1m = benchmark.get('1m');
  const missing: string[] = [];

  if (benchmark3m == null || benchmark1m == null) {
    return {
      points: [],
      missing: SECTOR_SPDRS.map((s) => s.ticker),
    };
  }

  const raw = SECTOR_SPDRS.map((s) => {
    const r3 = byTW.get(s.ticker)?.get('3m');
    const r1 = byTW.get(s.ticker)?.get('1m');
    if (r3 == null || r1 == null) {
      missing.push(s.ticker);
      return null;
    }
    return {
      ticker: s.ticker,
      name: s.name,
      gics: s.gics,
      rRel: r3 - benchmark3m,
      mRel: r1 - benchmark1m,
    };
  }).filter((p): p is NonNullable<typeof p> => p !== null);

  if (raw.length < 2) {
    return {
      points: raw.map((r) => ({
        ...r,
        rsRatio: r.rRel,
        rsMomentum: r.mRel,
        magnitude: Math.hypot(r.rRel, r.mRel),
      })),
      missing,
    };
  }

  const meanR = raw.reduce((a, b) => a + b.rRel, 0) / raw.length;
  const meanM = raw.reduce((a, b) => a + b.mRel, 0) / raw.length;
  const stdR = Math.sqrt(raw.reduce((a, b) => a + (b.rRel - meanR) ** 2, 0) / raw.length) || 1;
  const stdM = Math.sqrt(raw.reduce((a, b) => a + (b.mRel - meanM) ** 2, 0) / raw.length) || 1;

  return {
    points: raw.map((r) => {
      const rsRatio = (r.rRel - meanR) / stdR;
      const rsMomentum = (r.mRel - meanM) / stdM;
      return {
        ticker: r.ticker,
        name: r.name,
        gics: r.gics,
        rsRatio,
        rsMomentum,
        magnitude: Math.hypot(rsRatio, rsMomentum),
      };
    }),
    missing,
  };
}

export function useRotationData() {
  return useQuery<RotationData>({
    queryKey: ['rotation', ALL_TICKERS, ROTATION_WINDOWS.map((w) => w.label).join(',')],
    queryFn: async () => {
      const raw = await getRotationData(ALL_TICKERS, [...ROTATION_WINDOWS]);
      const { byTickerWindow, startDayByTickerWindow, endDayByTicker } = indexReturns(raw);

      const available = [...byTickerWindow.keys()];
      const missing = ALL_TICKERS.filter((t) => !byTickerWindow.has(t));
      const benchmark = byTickerWindow.get('SPY') ?? new Map<WindowLabel, number>();

      const sectorRanks = buildSectorRanks(byTickerWindow, benchmark);
      const { rotatingIn, rotatingOut } = buildRotation(sectorRanks, byTickerWindow, benchmark);

      return {
        raw,
        byTickerWindow,
        startDayByTickerWindow,
        endDayByTicker,
        available,
        missing,
        riskPulse: buildRiskPulse(byTickerWindow),
        rrg: buildRRG(byTickerWindow, benchmark),
        benchmarkReturns: benchmark,
        sectorRanks,
        leader: sectorRanks[0] ?? null,
        laggard: sectorRanks[sectorRanks.length - 1] ?? null,
        rotatingIn,
        rotatingOut,
        styleRatios: buildStyleRatios(byTickerWindow),
      };
    },
    staleTime: 300_000,
  });
}
