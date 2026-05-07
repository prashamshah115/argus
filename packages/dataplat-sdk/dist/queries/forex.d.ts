/**
 * Forex OHLCV queries (daily + intraday).
 * Tables: forex_ohlcv_daily, forex_ohlcv_intraday
 * Volume is Float64.
 * Intraday intervals: 1m, 5m, 15m, 30m, 1h, 4h
 */
import type { DataPlatClient } from '../client.js';
import type { ForexOHLCVDaily, ForexOHLCVIntraday, ForexOHLCVParams, ForexIntradayParams } from '../types.js';
/**
 * Get daily forex OHLCV for a single symbol.
 */
export declare function getForexDaily(client: DataPlatClient, params: ForexOHLCVParams): Promise<ForexOHLCVDaily[]>;
/**
 * Get daily forex OHLCV for multiple symbols.
 */
export declare function getForexDailyMulti(client: DataPlatClient, symbols: string[], start?: string, end?: string): Promise<ForexOHLCVDaily[]>;
/**
 * Get intraday forex OHLCV for a single symbol and interval.
 * Valid intervals: 1m, 5m, 15m, 30m, 1h, 4h
 */
export declare function getForexIntraday(client: DataPlatClient, params: ForexIntradayParams): Promise<ForexOHLCVIntraday[]>;
/**
 * Get latest forex price (most recent daily bar).
 */
export declare function getForexLatest(client: DataPlatClient, symbol: string): Promise<ForexOHLCVDaily | null>;
/**
 * List all available forex symbols in the database.
 */
export declare function getForexSymbols(client: DataPlatClient): Promise<string[]>;
//# sourceMappingURL=forex.d.ts.map