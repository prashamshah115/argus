import type { DataPlatClient } from '../client.js';
import type { DateRangeParams } from '../types.js';
/** Earnings calendar entry (past or scheduled) */
export interface EarningsCalendarEntry {
    ticker: string;
    reportDate: string;
    epsActual: number | null;
    epsEstimated: number | null;
    revenueActual: number | null;
    revenueEstimated: number | null;
    lastUpdated: string | null;
}
/** Earnings surprise calculation */
export interface EarningsSurprise {
    ticker: string;
    reportDate: string;
    epsActual: number | null;
    epsEstimated: number | null;
    epsSurprise: number | null;
    epsSurprisePct: number | null;
    revenueActual: number | null;
    revenueEstimated: number | null;
    revenueSurprise: number | null;
    revenueSurprisePct: number | null;
}
/** Upcoming earnings entry */
export interface UpcomingEarnings {
    ticker: string;
    reportDate: string;
    epsEstimated: number | null;
    revenueEstimated: number | null;
    daysUntil: number;
}
/**
 * Get earnings calendar for a ticker.
 */
export declare function getEarningsCalendar(client: DataPlatClient, ticker: string, params?: DateRangeParams): Promise<EarningsCalendarEntry[]>;
/**
 * Get earnings calendar for a date range (all tickers).
 */
export declare function getEarningsCalendarByDate(client: DataPlatClient, params: DateRangeParams): Promise<EarningsCalendarEntry[]>;
/**
 * Get upcoming earnings for next N days.
 */
export declare function getUpcomingEarnings(client: DataPlatClient, days?: number, tickers?: string[]): Promise<UpcomingEarnings[]>;
/**
 * Get earnings surprises for a ticker.
 */
export declare function getEarningsSurprises(client: DataPlatClient, ticker: string, params?: DateRangeParams & {
    limit?: number;
}): Promise<EarningsSurprise[]>;
/**
 * Get recent earnings beats/misses.
 */
export declare function getRecentEarningsSurprises(client: DataPlatClient, days?: number, type?: 'beat' | 'miss' | 'all', limit?: number): Promise<EarningsSurprise[]>;
/** Aggregated earnings stats for a ticker */
export interface EarningsStats {
    ticker: string;
    totalReports: number;
    beatCount: number;
    missCount: number;
    meetCount: number;
    beatRate: number;
    avgSurprisePct: number | null;
}
/**
 * Get earnings beat/miss stats for a ticker.
 */
export declare function getEarningsStats(client: DataPlatClient, ticker: string, years?: number): Promise<EarningsStats | null>;
/**
 * Get earnings for the current week.
 */
export declare function getThisWeekEarnings(client: DataPlatClient): Promise<EarningsCalendarEntry[]>;
//# sourceMappingURL=calendar.d.ts.map