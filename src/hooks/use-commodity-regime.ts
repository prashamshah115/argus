import { useQuery } from '@tanstack/react-query';
import {
  getCommodityOHLCVMulti,
  getTreasuryYields,
  getInflationExpectations,
  getCrossAssetCorrelation,
} from '@/lib/sdk';
import type { CommodityOHLCV } from '@dataplat/sdk';

// Tickers needed for ratios + the wider dollar-sensitivity scan.
const RATIO_TICKERS = ['GC=F', 'HG=F', 'LBS=F', 'SI=F'];
const SENSITIVITY_TICKERS = [
  'GC=F', 'SI=F', 'HG=F', 'PL=F', 'PA=F',
  'CL=F', 'BZ=F', 'NG=F', 'RB=F', 'HO=F',
  'ZC=F', 'ZW=F', 'ZS=F',
  'KC=F', 'SB=F', 'CT=F', 'CC=F',
  'LBS=F',
];

const COMMODITY_NAMES: Record<string, string> = {
  'GC=F': 'Gold', 'SI=F': 'Silver', 'HG=F': 'Copper', 'PL=F': 'Platinum', 'PA=F': 'Palladium',
  'CL=F': 'WTI Crude', 'BZ=F': 'Brent', 'NG=F': 'Nat Gas', 'RB=F': 'Gasoline', 'HO=F': 'Heating Oil',
  'ZC=F': 'Corn', 'ZW=F': 'Wheat', 'ZS=F': 'Soybeans',
  'KC=F': 'Coffee', 'SB=F': 'Sugar', 'CT=F': 'Cotton', 'CC=F': 'Cocoa',
  'LBS=F': 'Lumber', 'ALI=F': 'Aluminum', 'ZM=F': 'Soy Meal', 'ZL=F': 'Soy Oil', 'OJ=F': 'OJ',
  'LE=F': 'Live Cattle', 'HE=F': 'Lean Hogs', 'GF=F': 'Feeder Cattle',
};

const COMMODITY_GROUPS: Record<string, string[]> = {
  Metals: ['GC=F', 'SI=F', 'HG=F', 'PL=F', 'PA=F'],
  Energy: ['CL=F', 'BZ=F', 'NG=F', 'RB=F', 'HO=F'],
  Grains: ['ZC=F', 'ZW=F', 'ZS=F'],
  Softs: ['KC=F', 'SB=F', 'CT=F', 'CC=F', 'LBS=F'],
};

export interface RealYieldGoldPoint {
  date: string;
  realYield: number;
  goldClose: number;
}

export interface MacroRatio {
  label: string;
  numerator: string;
  denominator: string;
  numeratorName: string;
  denominatorName: string;
  series: { date: string; value: number }[]; // ratio time series (last 1yr)
  latest: number;
  zScore: number;             // (latest - 1y mean) / 1y std
  pctVsMean: number;          // (latest / 1y mean - 1) * 100
  interpretation: string;     // human-readable regime hint
}

export interface DollarSensitivityRow {
  ticker: string;
  name: string;
  group: string;
  correlation90d: number;
}

export interface CommodityRegimeData {
  realYieldGold: RealYieldGoldPoint[];
  ratios: MacroRatio[];
  dollarSensitivity: DollarSensitivityRow[];
  latestRealYield: number | null;
  latestNominal10Y: number | null;
  latest5YInflation: number | null;
  realYieldDirection30d: number | null; // bps change over last 30 trading days
  latestGold: number | null;
}

function rollingMeanStd(vals: number[]): { mean: number; std: number } {
  if (vals.length === 0) return { mean: 0, std: 1 };
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
  return { mean, std: Math.sqrt(variance) || 1 };
}

function buildPriceMap(rows: CommodityOHLCV[]): Map<string, Map<string, number>> {
  const out = new Map<string, Map<string, number>>();
  for (const r of rows) {
    if (!out.has(r.ticker)) out.set(r.ticker, new Map());
    out.get(r.ticker)!.set(r.date, r.close);
  }
  return out;
}

function buildRatio(
  byTicker: Map<string, Map<string, number>>,
  num: string,
  den: string,
  scale: number,
  label: string,
  interpretationBuilder: (z: number) => string,
): MacroRatio | null {
  const numMap = byTicker.get(num);
  const denMap = byTicker.get(den);
  if (!numMap || !denMap) return null;

  const dates = [...numMap.keys()].filter((d) => denMap.has(d)).sort();
  if (dates.length === 0) return null;

  const series = dates.map((d) => {
    const a = numMap.get(d)!;
    const b = denMap.get(d)!;
    return { date: d, value: b > 0 ? (a / b) * scale : 0 };
  }).filter((p) => isFinite(p.value));

  if (series.length === 0) return null;

  const latest = series[series.length - 1]!.value;
  const window = series.slice(-252).map((p) => p.value);
  const { mean, std } = rollingMeanStd(window);
  const zScore = (latest - mean) / std;

  return {
    label,
    numerator: num,
    denominator: den,
    numeratorName: COMMODITY_NAMES[num] ?? num,
    denominatorName: COMMODITY_NAMES[den] ?? den,
    series,
    latest,
    zScore,
    pctVsMean: ((latest / mean) - 1) * 100,
    interpretation: interpretationBuilder(zScore),
  };
}

function copperGoldInterpretation(z: number): string {
  if (z > 1) return 'Pro-cyclical · growth tailwind';
  if (z > 0.25) return 'Modestly pro-growth';
  if (z > -0.25) return 'Neutral regime';
  if (z > -1) return 'Defensive · growth softening';
  return 'Strongly defensive · gold leadership';
}

function lumberGoldInterpretation(z: number): string {
  if (z > 1) return 'Housing/risk supportive';
  if (z > 0.25) return 'Construction firming';
  if (z > -0.25) return 'Neutral';
  if (z > -1) return 'Housing/risk softening';
  return 'Stress signal · risk-off';
}

function alignRealYield(
  yields: Awaited<ReturnType<typeof getTreasuryYields>>,
  inflation: Awaited<ReturnType<typeof getInflationExpectations>>,
  goldByDate: Map<string, number>,
): RealYieldGoldPoint[] {
  const inflMap = new Map(inflation.map((r) => [r.date, r.market5Year]));
  const out: RealYieldGoldPoint[] = [];
  for (const y of yields) {
    if (y.yield10Year == null) continue;
    const inf = inflMap.get(y.date);
    if (inf == null) continue;
    const realYield = y.yield10Year - inf;
    const gold = goldByDate.get(y.date);
    if (gold == null) continue;
    out.push({ date: y.date, realYield, goldClose: gold });
  }
  return out;
}

export function useCommodityRegime(enabled = true) {
  return useQuery<CommodityRegimeData>({
    queryKey: ['commodity-regime'],
    enabled,
    staleTime: 300_000,
    queryFn: async () => {
      // 3-year window for ratios, 1-year for dollar sensitivity
      const ratioStart = new Date(Date.now() - 3 * 365 * 86400_000).toISOString().slice(0, 10);
      const macroStart = new Date(Date.now() - 5 * 365 * 86400_000).toISOString().slice(0, 10);

      const [ratioOhlcv, sensitivityOhlcv, yields, inflation, sensitivityCorr] = await Promise.all([
        getCommodityOHLCVMulti(RATIO_TICKERS, { start: ratioStart }),
        getCommodityOHLCVMulti(SENSITIVITY_TICKERS, { start: ratioStart }),
        getTreasuryYields({ start: macroStart }),
        getInflationExpectations({ start: macroStart }),
        getCrossAssetCorrelation(SENSITIVITY_TICKERS, ['UUP'], 90),
      ]);

      const ratioPriceMap = buildPriceMap(ratioOhlcv);
      const goldByDate = ratioPriceMap.get('GC=F') ?? new Map();

      const realYieldGold = alignRealYield(yields, inflation, goldByDate);

      const copperGold = buildRatio(
        ratioPriceMap, 'HG=F', 'GC=F', 100, 'Copper / Gold',
        copperGoldInterpretation,
      );
      const lumberGold = buildRatio(
        ratioPriceMap, 'LBS=F', 'GC=F', 1, 'Lumber / Gold',
        lumberGoldInterpretation,
      );

      const ratios: MacroRatio[] = [copperGold, lumberGold].filter(
        (r): r is MacroRatio => r !== null,
      );

      // Dollar sensitivity: build group lookup so the UI can group rows.
      const groupOf: Record<string, string> = {};
      for (const [g, tickers] of Object.entries(COMMODITY_GROUPS)) {
        for (const t of tickers) groupOf[t] = g;
      }

      const dollarSensitivity: DollarSensitivityRow[] = sensitivityCorr
        .filter((p) => (p.tickerA === 'UUP') !== (p.tickerB === 'UUP')) // exactly one side is UUP
        .map((p) => {
          const commodity = p.tickerA === 'UUP' ? p.tickerB : p.tickerA;
          return {
            ticker: commodity,
            name: COMMODITY_NAMES[commodity] ?? commodity,
            group: groupOf[commodity] ?? 'Other',
            correlation90d: p.correlation,
          };
        });

      // Latest real-yield + 30d direction
      const latestRY = realYieldGold[realYieldGold.length - 1]?.realYield ?? null;
      const ryAt30 = realYieldGold.length > 30
        ? realYieldGold[realYieldGold.length - 31]?.realYield ?? null
        : null;
      const realYieldDirection30d = latestRY != null && ryAt30 != null
        ? (latestRY - ryAt30) * 100  // bps
        : null;

      const latestNominal10Y = yields[yields.length - 1]?.yield10Year ?? null;
      const latest5YInflation = inflation[inflation.length - 1]?.market5Year ?? null;

      const latestGold = sensitivityOhlcv
        .filter((r) => r.ticker === 'GC=F')
        .at(-1)?.close ?? null;

      return {
        realYieldGold,
        ratios,
        dollarSensitivity,
        latestRealYield: latestRY,
        latestNominal10Y,
        latest5YInflation,
        realYieldDirection30d,
        latestGold,
      };
    },
  });
}

export const COMMODITY_REGIME_GROUPS = COMMODITY_GROUPS;
