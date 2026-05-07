import type { DataPlatClient } from '../client.js';
import type { DateRangeParams } from '../types.js';
/** Analyst estimate period type */
export type AnalystEstimatePeriod = 'annual' | 'quarter';
/** Forward consensus estimates */
export interface AnalystEstimate {
    ticker: string;
    date: string;
    period: AnalystEstimatePeriod;
    revenueLow: number | null;
    revenueHigh: number | null;
    revenueAvg: number | null;
    ebitdaLow: number | null;
    ebitdaHigh: number | null;
    ebitdaAvg: number | null;
    ebitLow: number | null;
    ebitHigh: number | null;
    ebitAvg: number | null;
    netIncomeLow: number | null;
    netIncomeHigh: number | null;
    netIncomeAvg: number | null;
    epsLow: number | null;
    epsHigh: number | null;
    epsAvg: number | null;
    sgaLow: number | null;
    sgaHigh: number | null;
    sgaAvg: number | null;
    numAnalystsRevenue: number | null;
    numAnalystsEps: number | null;
}
/** Price target consensus snapshot */
export interface PriceTargetConsensus {
    ticker: string;
    snapshotDate: string;
    targetHigh: number | null;
    targetLow: number | null;
    targetConsensus: number | null;
    targetMedian: number | null;
    lastMonthCount: number | null;
    lastMonthAvg: number | null;
    lastQuarterCount: number | null;
    lastQuarterAvg: number | null;
    lastYearCount: number | null;
    lastYearAvg: number | null;
    allTimeCount: number | null;
    allTimeAvg: number | null;
    publishers: string[];
}
/** Individual price target change event */
export interface PriceTargetChange {
    ticker: string;
    publishedDate: string;
    newsPublisher: string;
    newsUrl: string;
    newsTitle: string;
    analystCompany: string;
    analystName: string;
    priceTargetOld: number | null;
    priceTargetNew: number | null;
    priceWhenPosted: number | null;
}
/** Analyst grade action type */
export type GradeAction = 'upgrade' | 'downgrade' | 'maintain' | 'initiate' | 'reiterate';
/** Individual analyst grade event */
export interface AnalystGrade {
    ticker: string;
    date: string;
    gradingCompany: string;
    previousGrade: string | null;
    newGrade: string;
    action: GradeAction;
}
/** Analyst grades consensus distribution */
export interface AnalystGradesConsensus {
    ticker: string;
    snapshotDate: string;
    strongBuy: number;
    buy: number;
    hold: number;
    sell: number;
    strongSell: number;
    consensus: string;
}
/**
 * Get analyst estimates for a ticker.
 */
export declare function getAnalystEstimates(client: DataPlatClient, ticker: string, params?: {
    period?: AnalystEstimatePeriod;
} & DateRangeParams): Promise<AnalystEstimate[]>;
/**
 * Get latest analyst estimates for a ticker.
 */
export declare function getAnalystEstimatesLatest(client: DataPlatClient, ticker: string, period?: AnalystEstimatePeriod): Promise<AnalystEstimate | null>;
/**
 * Get price target consensus for a ticker.
 */
export declare function getPriceTargetConsensus(client: DataPlatClient, ticker: string): Promise<PriceTargetConsensus | null>;
/**
 * Get price target consensus history for a ticker.
 */
export declare function getPriceTargetConsensusHistory(client: DataPlatClient, ticker: string, params?: DateRangeParams): Promise<PriceTargetConsensus[]>;
/**
 * Get price target changes for a ticker.
 */
export declare function getPriceTargetChanges(client: DataPlatClient, ticker: string, params?: DateRangeParams & {
    limit?: number;
}): Promise<PriceTargetChange[]>;
/**
 * Get analyst grades (rating actions) for a ticker.
 */
export declare function getAnalystGrades(client: DataPlatClient, ticker: string, params?: DateRangeParams & {
    limit?: number;
}): Promise<AnalystGrade[]>;
/**
 * Get analyst grades consensus distribution for a ticker.
 */
export declare function getAnalystGradesConsensus(client: DataPlatClient, ticker: string): Promise<AnalystGradesConsensus | null>;
/**
 * Get analyst grades consensus for multiple tickers.
 */
export declare function getAnalystGradesConsensusMulti(client: DataPlatClient, tickers: string[]): Promise<AnalystGradesConsensus[]>;
//# sourceMappingURL=analyst.d.ts.map