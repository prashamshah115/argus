/**
 * Index OHLCV queries (daily + intraday).
 * Tables: indexes_ohlcv_daily, indexes_ohlcv_intraday
 * Volume is Float64.
 * Intraday intervals: 1m, 5m, 15m, 30m, 1h (NO 4h - FMP returns HTTP 402 on Premium)
 */
import type { DataPlatClient } from '../client.js';
import type { IndexOHLCVDaily, IndexOHLCVIntraday, IndexOHLCVParams, IndexIntradayParams } from '../types.js';
/**
 * Get daily index OHLCV for a single symbol.
 */
export declare function getIndexDaily(client: DataPlatClient, params: IndexOHLCVParams): Promise<IndexOHLCVDaily[]>;
/**
 * Get daily index OHLCV for multiple symbols.
 */
export declare function getIndexDailyMulti(client: DataPlatClient, symbols: string[], start?: string, end?: string): Promise<IndexOHLCVDaily[]>;
/**
 * Get intraday index OHLCV for a single symbol and interval.
 * Valid intervals: 1m, 5m, 15m, 30m, 1h
 * NOTE: 4h is NOT supported for indexes (FMP returns HTTP 402).
 */
export declare function getIndexIntraday(client: DataPlatClient, params: IndexIntradayParams): Promise<IndexOHLCVIntraday[]>;
/**
 * Get latest index price (most recent daily bar).
 */
export declare function getIndexLatest(client: DataPlatClient, symbol: string): Promise<IndexOHLCVDaily | null>;
/**
 * List all available index symbols in the database.
 */
export declare function getIndexSymbols(client: DataPlatClient): Promise<string[]>;
//# sourceMappingURL=indexes.d.ts.map