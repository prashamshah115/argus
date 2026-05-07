/**
 * Signal queries: market breadth, 52-week highs/lows, dividend changes,
 * notable insider buys, upcoming dividends.
 * All backed by ClickHouse views (migration 027).
 */
import type { DataPlatClient } from '../client.js';
export interface MarketBreadth {
    advancers: number;
    decliners: number;
    unchanged: number;
    total: number;
    avgChange: number;
    medianChange: number;
}
export interface HighLowCounts {
    newHighs: number;
    newLows: number;
    total: number;
}
export interface HighLowTicker {
    ticker: string;
    name: string;
    close: number;
    changePct: number;
    volume: number;
}
export interface DividendChange {
    ticker: string;
    name: string;
    prevAmount: number;
    latestAmount: number;
    changePct: number;
    exDate: string;
}
export interface NotableInsiderBuy {
    ticker: string;
    name: string;
    title: string | null;
    shares: number;
    price: number | null;
    value: number | null;
    filedDate: string;
}
export interface UpcomingDividend {
    ticker: string;
    name: string;
    amount: number;
    exDate: string;
}
export declare function getMarketBreadth(client: DataPlatClient): Promise<MarketBreadth>;
export declare function get52WeekHighLowCounts(client: DataPlatClient): Promise<HighLowCounts>;
export declare function get52WeekHighs(client: DataPlatClient, limit?: number): Promise<HighLowTicker[]>;
export declare function get52WeekLows(client: DataPlatClient, limit?: number): Promise<HighLowTicker[]>;
export declare function getDividendChanges(client: DataPlatClient, limit?: number): Promise<DividendChange[]>;
export declare function getNotableInsiderBuys(client: DataPlatClient, limit?: number): Promise<NotableInsiderBuy[]>;
export declare function getUpcomingDividends(client: DataPlatClient, limit?: number): Promise<UpcomingDividend[]>;
//# sourceMappingURL=signals.d.ts.map