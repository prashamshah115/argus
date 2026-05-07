import type { DataPlatClient } from '../client.js';
import type { DateRangeParams } from '../types.js';
/** CFTC Commitments of Traders report */
export interface COTReport {
    cftcContractMarketCode: string;
    reportDate: string;
    symbol: string;
    name: string;
    sector: string;
    marketAndExchangeNames: string;
    cftcMarketCode: string;
    noncommercialLong: number | null;
    noncommercialShort: number | null;
    noncommercialSpreads: number | null;
    commercialLong: number | null;
    commercialShort: number | null;
    totalReportableLong: number | null;
    totalReportableShort: number | null;
    nonreportableLong: number | null;
    nonreportableShort: number | null;
    openInterestAll: number | null;
    changeNoncommercialLong: number | null;
    changeNoncommercialShort: number | null;
    changeCommercialLong: number | null;
    changeCommercialShort: number | null;
    pctOpenInterestNoncommLong: number | null;
    pctOpenInterestNoncommShort: number | null;
    pctOpenInterestCommLong: number | null;
    pctOpenInterestCommShort: number | null;
    tradersTotal: number | null;
    tradersNoncommLong: number | null;
    tradersNoncommShort: number | null;
    tradersCommLong: number | null;
    tradersCommShort: number | null;
}
/** Net positioning summary for a contract */
export interface COTNetPositioning {
    symbol: string;
    name: string;
    reportDate: string;
    noncommercialNet: number;
    commercialNet: number;
    nonreportableNet: number;
    netChange: number | null;
}
/** Historical net positioning for trend analysis */
export interface COTNetHistory {
    reportDate: string;
    noncommercialNet: number;
    commercialNet: number;
    openInterestAll: number | null;
    netPctOi: number | null;
}
/**
 * Get COT reports for a symbol.
 */
export declare function getCOTReports(client: DataPlatClient, symbol: string, params?: DateRangeParams & {
    limit?: number;
}): Promise<COTReport[]>;
/**
 * Get latest COT report for a symbol.
 */
export declare function getCOTReportLatest(client: DataPlatClient, symbol: string): Promise<COTReport | null>;
/**
 * Get list of available COT symbols.
 */
export declare function getCOTSymbols(client: DataPlatClient): Promise<Array<{
    symbol: string;
    name: string;
    sector: string;
}>>;
/**
 * Get COT reports by sector.
 */
export declare function getCOTReportsBySector(client: DataPlatClient, sector: string, params?: DateRangeParams): Promise<COTReport[]>;
/**
 * Get net positioning for all symbols (latest report).
 */
export declare function getCOTNetPositioning(client: DataPlatClient): Promise<COTNetPositioning[]>;
/**
 * Get historical net positioning for a symbol.
 */
export declare function getCOTNetHistory(client: DataPlatClient, symbol: string, params?: DateRangeParams & {
    limit?: number;
}): Promise<COTNetHistory[]>;
/** Symbol with extreme speculator positioning */
export interface COTExtreme {
    symbol: string;
    name: string;
    reportDate: string;
    noncommercialNet: number;
    pctile: number;
    direction: 'long' | 'short';
}
/**
 * Get symbols with extreme speculator positioning (top/bottom percentiles).
 */
export declare function getCOTExtremes(client: DataPlatClient, threshold?: number, weeks?: number): Promise<COTExtreme[]>;
//# sourceMappingURL=cot.d.ts.map