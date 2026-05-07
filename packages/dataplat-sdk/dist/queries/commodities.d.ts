import type { DataPlatClient } from '../client.js';
import type { DateRangeParams } from '../types.js';
/** Supported intervals for commodity OHLCV data */
export type CommodityOHLCVInterval = '15m' | '30m' | '1h' | '2h' | '4h' | '1d' | '1wk' | '1mo' | '1q' | '1yr';
/** OHLCV bar for multi-interval commodity data */
export interface CommodityOHLCVBar {
    ticker: string;
    name: string;
    /** ISO timestamp string (intraday) or date string (daily+) */
    time: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
/** Latest return per commodity ticker */
export interface CommodityLatestReturn {
    ticker: string;
    name: string;
    date: string;
    close: number;
    prevClose: number | null;
    returnPct: number | null;
}
/** EIA energy spot prices (daily) */
export interface EnergySpotPrice {
    date: string;
    wtiCrude: number | null;
    brentCrude: number | null;
    naturalGas: number | null;
    gasoline: number | null;
    heatingOil: number | null;
}
/** Latest EIA energy spot prices */
export interface EnergySpotLatest {
    date: string;
    wtiCrude: number | null;
    brentCrude: number | null;
    naturalGas: number | null;
    gasoline: number | null;
    heatingOil: number | null;
}
/** Commodity futures OHLCV bar */
export interface CommodityOHLCV {
    ticker: string;
    name: string;
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
/** Latest close for each commodity */
export interface CommodityLatest {
    ticker: string;
    name: string;
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
}
/** Daily return for a commodity */
export interface CommodityReturn {
    ticker: string;
    name: string;
    date: string;
    close: number;
    prevClose: number | null;
    returnPct: number | null;
}
export interface BrentWTISpread {
    date: string;
    wtiCrude: number;
    brentCrude: number;
    spread: number;
    spreadPct: number;
}
export interface PetroleumWeekly {
    date: string;
    crudeProduction: number | null;
    crudeImports: number | null;
    crudeExports: number | null;
    crudeNetImports: number | null;
    crudeStocks: number | null;
    sprStocks: number | null;
    totalStocks: number | null;
    productSupplied: number | null;
    gasolineSupplied: number | null;
    distillateSupplied: number | null;
    jetFuelSupplied: number | null;
    refineryUtilization: number | null;
    refineryInputs: number | null;
    daysOfSupply: number | null;
    crudeStocksWow: number | null;
    sprStocksWow: number | null;
}
export interface PetroleumStocksVs5Yr {
    date: string;
    currentStocks: number;
    fiveYrAvg: number;
    fiveYrMin: number;
    fiveYrMax: number;
    vsAvg: number;
    vsAvgPct: number;
}
export interface OPECShare {
    date: string;
    opecProduction: number | null;
    saudiProduction: number | null;
    iranProduction: number | null;
    iraqProduction: number | null;
    uaeProduction: number | null;
    russiaProduction: number | null;
    usProduction: number | null;
    worldProduction: number | null;
    saudiPct: number | null;
    iranPct: number | null;
    iraqPct: number | null;
    uaePct: number | null;
    opecMom: number | null;
    iranMom: number | null;
    usMom: number | null;
}
export interface PersianGulfDependency {
    date: string;
    importsPersianGulf: number | null;
    importsTotal: number | null;
    gulfPct: number | null;
    gulfMom: number | null;
    totalMom: number | null;
}
export declare function getEnergySpotPrices(client: DataPlatClient, params?: DateRangeParams): Promise<EnergySpotPrice[]>;
export declare function getEnergySpotLatest(client: DataPlatClient): Promise<EnergySpotLatest | null>;
export declare function getCommodityOHLCV(client: DataPlatClient, ticker: string, params?: DateRangeParams): Promise<CommodityOHLCV[]>;
export declare function getCommodityOHLCVMulti(client: DataPlatClient, tickers: string[], params?: DateRangeParams): Promise<CommodityOHLCV[]>;
export declare function getCommodityLatest(client: DataPlatClient): Promise<CommodityLatest[]>;
export declare function getCommodityReturns(client: DataPlatClient, ticker: string, params?: DateRangeParams): Promise<CommodityReturn[]>;
/** List all available commodity tickers */
export declare function getCommodityTickers(client: DataPlatClient): Promise<string[]>;
export declare function getBrentWTISpread(client: DataPlatClient, params?: DateRangeParams): Promise<BrentWTISpread[]>;
export declare function getPetroleumWeekly(client: DataPlatClient, params?: DateRangeParams): Promise<PetroleumWeekly[]>;
export declare function getPetroleumStocksVs5Yr(client: DataPlatClient): Promise<PetroleumStocksVs5Yr[]>;
export declare function getOPECShare(client: DataPlatClient, params?: DateRangeParams): Promise<OPECShare[]>;
export declare function getPersianGulfDependency(client: DataPlatClient, params?: DateRangeParams): Promise<PersianGulfDependency[]>;
/** Get commodity OHLCV data for a specific interval */
export declare function getCommodityOHLCVInterval(client: DataPlatClient, ticker: string, interval: CommodityOHLCVInterval, params?: DateRangeParams): Promise<CommodityOHLCVBar[]>;
/** Get latest return for each commodity ticker */
export declare function getCommodityLatestReturns(client: DataPlatClient): Promise<CommodityLatestReturn[]>;
export interface CommodityCorrelationPair {
    tickerA: string;
    tickerB: string;
    correlation: number;
}
export interface RollingCorrelationPoint {
    date: string;
    correlation: number;
}
/**
 * Compute pairwise correlation matrix for commodity futures.
 * Uses daily close prices over the specified lookback window.
 */
export declare function getCommodityCorrelationMatrix(client: DataPlatClient, tickers?: string[], days?: number): Promise<CommodityCorrelationPair[]>;
/**
 * Compute cross-asset correlation matrix combining commodities and equities.
 * Joins commodity daily closes with equity daily closes for correlation analysis.
 */
export declare function getCrossAssetCorrelation(client: DataPlatClient, commodityTickers: string[], equityTickers: string[], days?: number): Promise<CommodityCorrelationPair[]>;
/**
 * Compute rolling correlation time series between two tickers.
 * Pulls each ticker's daily close from whichever of `commodities_ohlcv` or
 * `ohlcv_daily_combined` has it — supports commodity-commodity, equity-equity, and
 * cross-asset pairs.
 */
export declare function getRollingCorrelation(client: DataPlatClient, tickerA: string, tickerB: string, windowDays?: number, lookbackDays?: number): Promise<RollingCorrelationPoint[]>;
export interface CommodityEquityLinkagePoint {
    ticker: string;
    /** Pearson correlation of log returns over the lookback window */
    correlation: number;
    /** Slope of equity return on commodity return: cov / var(commodity) */
    beta: number;
    /** Cumulative equity log return over the trailing 5 trading days, % */
    eq5dRet: number | null;
    /** Cumulative commodity log return over the trailing 5 trading days, % */
    com5dRet: number | null;
    /** Beta-adjusted residual over 5d (eq − beta*com), % */
    divergence5dPct: number | null;
    /** Cumulative equity log return over the trailing 21 trading days, % */
    eq21dRet: number | null;
    /** Cumulative commodity log return over the trailing 21 trading days, % */
    com21dRet: number | null;
    /** Beta-adjusted residual over 21d, % */
    divergence21dPct: number | null;
    /** Z-score of the 21d residual vs the historical residual stddev (~iid scaled) */
    divergenceZ: number | null;
}
/**
 * For each equity proxy, compute correlation, beta, and recent divergence vs
 * the commodity. Beta = covarSamp(eq, com) / varSamp(com) on daily log returns
 * over the lookback. Divergence is the cumulative residual of the regression
 * over the trailing 5 / 21 trading days. Z-score normalizes the 21d residual
 * by the historical residual stddev × sqrt(21).
 */
export declare function getCommodityEquityLinkage(client: DataPlatClient, commodityTicker: string, equityTickers: string[], lookbackDays?: number): Promise<CommodityEquityLinkagePoint[]>;
export interface CommodityMover {
    ticker: string;
    name: string;
    close: number;
    changePct: number;
}
/**
 * Get top commodity gainers and losers for the most recent trading day.
 * Returns both top N gainers and bottom N losers.
 */
export declare function getCommodityMovers(client: DataPlatClient, limit?: number): Promise<{
    gainers: CommodityMover[];
    losers: CommodityMover[];
}>;
export interface CommodityVolatility {
    ticker: string;
    name: string;
    volatility: number;
}
/**
 * Compute annualized realized volatility for each commodity over a lookback window.
 * Uses log returns and stddev, annualized by sqrt(252).
 */
export declare function getCommodityVolatility(client: DataPlatClient, days?: number): Promise<CommodityVolatility[]>;
export interface CommoditySpread {
    name: string;
    currentValue: number;
    avgValue: number;
    pctVsAvg: number;
}
/**
 * Calculate crack spread, crush spread, and other key commodity spreads.
 * - Crack spread: 2*RB + 1*HO - 3*CL ($/barrel, simplified 3:2:1 crack)
 * - Crush spread: ZM*0.022 + ZL*0.11 - ZS (soybean processing margin)
 * Returns current value, N-day average, and % vs average.
 */
export declare function getCommoditySpreads(client: DataPlatClient, days?: number): Promise<CommoditySpread[]>;
export interface SeasonalityPoint {
    month: number;
    avgClose: number;
    minClose: number;
    maxClose: number;
    currentYearClose: number | null;
}
/**
 * Get average price by month over N years, plus current year overlay.
 * Useful for identifying seasonal patterns in commodity prices.
 */
export declare function getCommoditySeasonality(client: DataPlatClient, ticker: string, years?: number): Promise<SeasonalityPoint[]>;
export interface CommodityRatio {
    name: string;
    tickerA: string;
    tickerB: string;
    currentRatio: number;
    avgRatio: number;
    stddev: number;
    zscore: number;
}
/**
 * Calculate key commodity ratios with z-scores for mean reversion signals.
 * Ratios: Gold/Silver, Crude/NatGas, Platinum/Gold, Corn/Wheat, Copper/Gold
 * Returns current ratio, 2-year average, stddev, and z-score.
 */
export declare function getCommodityRatios(client: DataPlatClient, lookbackDays?: number): Promise<CommodityRatio[]>;
//# sourceMappingURL=commodities.d.ts.map