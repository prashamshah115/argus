import type { OHLCVBar, Financial } from '../types.js';
/**
 * Normalize price series to base 100 at the first data point.
 * Used for comparing performance across tickers with different price levels.
 */
export declare function normalizeToBase100(bars: OHLCVBar[]): OHLCVBar[];
/**
 * Compute simple percentage returns from OHLCV bars.
 * Returns array of { time, returnPct } where returnPct is cumulative from start.
 */
export declare function computeCumulativeReturns(bars: OHLCVBar[]): {
    time: string;
    returnPct: number;
}[];
/**
 * Compute simple moving average from OHLCV close prices.
 */
export declare function computeSMA(bars: OHLCVBar[], period: number): {
    time: string;
    value: number;
}[];
/**
 * Compute exponential moving average from OHLCV close prices.
 */
export declare function computeEMA(bars: OHLCVBar[], period: number): {
    time: string;
    value: number;
}[];
/**
 * Compute YoY growth rates from financial data.
 * Groups by fiscal period and computes growth for each metric.
 */
export declare function computeYoYGrowth(financials: Financial[], metric: keyof Financial): {
    fiscalYear: string;
    fiscalPeriod: string;
    value: number | null;
    growthPct: number | null;
}[];
/**
 * Compute Bollinger Bands from OHLCV close prices.
 * Returns middle (SMA), upper (SMA + stdDev*mult), lower (SMA - stdDev*mult).
 */
export declare function computeBollingerBands(bars: OHLCVBar[], period?: number, multiplier?: number): {
    time: string;
    middle: number;
    upper: number;
    lower: number;
}[];
/**
 * Compute RSI (Relative Strength Index) from OHLCV close prices.
 */
export declare function computeRSI(bars: OHLCVBar[], period?: number): {
    time: string;
    value: number;
}[];
/**
 * Compute MACD (Moving Average Convergence Divergence).
 * Returns MACD line, signal line, and histogram.
 */
export declare function computeMACD(bars: OHLCVBar[], fastPeriod?: number, slowPeriod?: number, signalPeriod?: number): {
    time: string;
    macd: number;
    signal: number;
    histogram: number;
}[];
/**
 * Compute gross, operating, and net margins from financial data.
 */
export declare function computeMargins(financials: Financial[]): {
    periodEnd: string;
    fiscalYear: string;
    fiscalPeriod: string;
    grossMargin: number | null;
    operatingMargin: number | null;
    netMargin: number | null;
}[];
//# sourceMappingURL=transforms.d.ts.map