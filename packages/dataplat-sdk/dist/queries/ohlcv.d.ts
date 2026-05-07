import type { DataPlatClient } from '../client.js';
import type { OHLCVBar, OHLCVParams, OHLCVMultiParams, ReturnData, LatestPrice } from '../types.js';
export declare function getOHLCV(client: DataPlatClient, params: OHLCVParams): Promise<OHLCVBar[]>;
export declare function getOHLCVMulti(client: DataPlatClient, params: OHLCVMultiParams): Promise<OHLCVBar[]>;
export declare function getReturns(client: DataPlatClient, tickers: string[], start: string, end: string): Promise<ReturnData[]>;
export declare function getLatestPrices(client: DataPlatClient, tickers: string[]): Promise<LatestPrice[]>;
//# sourceMappingURL=ohlcv.d.ts.map