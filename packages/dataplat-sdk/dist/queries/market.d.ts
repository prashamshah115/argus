/**
 * Market-level queries: top movers, most active, sector performance, indices.
 * These are aggregation queries over ohlcv_daily_combined + universe.
 */
import type { DataPlatClient } from '../client.js';
export interface Mover {
    ticker: string;
    name: string;
    close: number;
    changePct: number;
    volume: number;
}
export interface SectorPerformance {
    sector: string;
    tickerCount: number;
    avgReturnPct: number;
}
export interface MiniBar {
    time: string;
    close: number;
}
export declare function getTopMovers(client: DataPlatClient, direction: 'gainers' | 'losers', limit?: number): Promise<Mover[]>;
export declare function getMostActive(client: DataPlatClient, limit?: number): Promise<Mover[]>;
export declare function getSectorPerformance(client: DataPlatClient, days?: number): Promise<SectorPerformance[]>;
/** Get last N days of close prices for sparkline rendering. */
export declare function getSparkline(client: DataPlatClient, ticker: string, days?: number): Promise<MiniBar[]>;
export interface TreemapTicker {
    ticker: string;
    name: string;
    sector: string;
    marketCap: number;
    close: number;
    changePct: number;
}
/** All tickers with sector, market cap, and daily return — for treemap heatmap.
 *  minMarketCap filters out tiny tiles that would be unreadable (default ~$55B). */
export declare function getTreemapData(client: DataPlatClient, minMarketCap?: number): Promise<TreemapTicker[]>;
export interface MomentumBar {
    date: string;
    returnPct: number;
}
/** Weekly returns for a ticker over N weeks — for momentum bar chart. */
export declare function getMomentumVelocity(client: DataPlatClient, ticker: string, weeks?: number): Promise<MomentumBar[]>;
export interface ScreenerRow {
    ticker: string;
    name: string;
    sector: string;
    exchange: string;
    marketCap: number;
    close: number;
    changePct: number;
    volume: number;
    revenue: number | null;
    netIncome: number | null;
    grossMargin: number | null;
    netMargin: number | null;
    pe: number | null;
}
/** Full screener data: universe + latest price + latest financials. */
export declare function getScreenerData(client: DataPlatClient): Promise<ScreenerRow[]>;
export interface CorrelationPair {
    tickerA: string;
    tickerB: string;
    correlation: number;
}
export declare function getCorrelationMatrix(client: DataPlatClient, tickers: string[], days?: number): Promise<CorrelationPair[]>;
export interface RotationReturn {
    ticker: string;
    windowLabel: string;
    windowDays: number;
    endDay: string;
    endClose: number;
    startClose: number;
    startDay: string;
    returnPct: number;
}
/** Multi-window returns for an arbitrary ticker basket. Tickers with no rows
 *  in ohlcv_daily_combined are silently absent from the result — the caller is
 *  expected to compare the response against the canonical request list and
 *  handle gaps in the UI. Used by the rotation page. */
export declare function getRotationData(client: DataPlatClient, tickers: string[], windows?: {
    label: string;
    days: number;
}[]): Promise<RotationReturn[]>;
/** Get sparklines for multiple tickers in one query. */
export declare function getSparklines(client: DataPlatClient, tickers: string[], days?: number): Promise<Record<string, MiniBar[]>>;
//# sourceMappingURL=market.d.ts.map