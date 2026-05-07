/**
 * Government trading queries — Senate + House stock disclosures.
 * Tables: senate_trades, house_trades.
 *
 * The `amount` field arrives from FMP as a string disclosure range like
 * `"$1,001 - $15,000"`. We store both the raw range and the parsed
 * min/max bounds for analytics.
 */
import type { DataPlatClient } from '../client.js';
import type { SenateTrade, HouseTrade, DateRangeParams } from '../types.js';
/** Senator trades for a specific ticker. */
export declare function getSenateTradesByTicker(client: DataPlatClient, params: {
    ticker: string;
    limit?: number;
} & DateRangeParams): Promise<SenateTrade[]>;
/** Latest senator trades across all tickers. */
export declare function getLatestSenateTrades(client: DataPlatClient, params?: {
    limit?: number;
} & DateRangeParams): Promise<SenateTrade[]>;
/** House Rep trades for a specific ticker. */
export declare function getHouseTradesByTicker(client: DataPlatClient, params: {
    ticker: string;
    limit?: number;
} & DateRangeParams): Promise<HouseTrade[]>;
/** Latest House Rep trades across all tickers. */
export declare function getLatestHouseTrades(client: DataPlatClient, params?: {
    limit?: number;
} & DateRangeParams): Promise<HouseTrade[]>;
/** Aggregate gov-trading volume per ticker over a window — bullish bias detection. */
export declare function getGovTradingVolume(client: DataPlatClient, params: {
    tickers: string[];
} & DateRangeParams): Promise<{
    ticker: string;
    senateBuyCount: number;
    senateSellCount: number;
    houseBuyCount: number;
    houseSellCount: number;
}[]>;
//# sourceMappingURL=gov-trading.d.ts.map