/**
 * Crypto OHLCV queries (daily + intraday).
 * Tables: crypto_ohlcv_daily, crypto_ohlcv_intraday
 * Volume is Float64 (fractional on crypto intraday).
 * Intraday intervals: 1m, 5m, 15m, 30m, 1h, 4h
 */
import type { DataPlatClient } from '../client.js';
import type { CryptoOHLCVDaily, CryptoOHLCVIntraday, CryptoOHLCVParams, CryptoIntradayParams } from '../types.js';
/**
 * Get daily crypto OHLCV for a single symbol.
 */
export declare function getCryptoDaily(client: DataPlatClient, params: CryptoOHLCVParams): Promise<CryptoOHLCVDaily[]>;
/**
 * Get daily crypto OHLCV for multiple symbols.
 */
export declare function getCryptoDailyMulti(client: DataPlatClient, symbols: string[], start?: string, end?: string): Promise<CryptoOHLCVDaily[]>;
/**
 * Get intraday crypto OHLCV for a single symbol and interval.
 * Valid intervals: 1m, 5m, 15m, 30m, 1h, 4h
 */
export declare function getCryptoIntraday(client: DataPlatClient, params: CryptoIntradayParams): Promise<CryptoOHLCVIntraday[]>;
/**
 * Get latest crypto price (most recent daily bar).
 */
export declare function getCryptoLatest(client: DataPlatClient, symbol: string): Promise<CryptoOHLCVDaily | null>;
/**
 * List all available crypto symbols in the database.
 */
export declare function getCryptoSymbols(client: DataPlatClient): Promise<string[]>;
//# sourceMappingURL=crypto.d.ts.map