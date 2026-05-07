/**
 * ETF queries (info, holdings, weightings, asset exposure).
 * Tables: etf_info, etf_holdings, etf_sector_weightings, etf_country_weightings, etf_asset_exposure
 */
import type { DataPlatClient } from '../client.js';
import type { ETFInfo, ETFHolding, ETFSectorWeighting, ETFCountryWeighting, ETFAssetExposure } from '../types.js';
/**
 * Get ETF info/metadata for a single symbol.
 */
export declare function getETFInfo(client: DataPlatClient, symbol: string): Promise<ETFInfo | null>;
/**
 * Get ETF info for multiple symbols.
 */
export declare function getETFInfoMulti(client: DataPlatClient, symbols: string[]): Promise<ETFInfo[]>;
/**
 * Search ETFs by name or symbol.
 */
export declare function searchETFs(client: DataPlatClient, query: string, limit?: number): Promise<ETFInfo[]>;
/**
 * Get holdings for an ETF.
 * Returns latest snapshot by default.
 */
export declare function getETFHoldings(client: DataPlatClient, etfSymbol: string, asOfDate?: string): Promise<ETFHolding[]>;
/**
 * Get sector weightings for an ETF.
 */
export declare function getETFSectorWeightings(client: DataPlatClient, etfSymbol: string, asOfDate?: string): Promise<ETFSectorWeighting[]>;
/**
 * Get country weightings for an ETF.
 * Note: FMP returns weight as "97.38%" string, schema stores as Float64.
 */
export declare function getETFCountryWeightings(client: DataPlatClient, etfSymbol: string, asOfDate?: string): Promise<ETFCountryWeighting[]>;
/**
 * Get all ETFs that hold a given asset (reverse lookup).
 * Example: Find all ETFs holding AAPL.
 */
export declare function getETFsHoldingAsset(client: DataPlatClient, holdingSymbol: string, limit?: number): Promise<ETFAssetExposure[]>;
/**
 * List all ETF symbols in the database.
 */
export declare function getETFSymbols(client: DataPlatClient): Promise<string[]>;
//# sourceMappingURL=etf.d.ts.map