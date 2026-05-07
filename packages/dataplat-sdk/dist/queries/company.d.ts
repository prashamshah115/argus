/**
 * Company extras queries (executives, peers, float, market cap, M&A, institutional holders).
 * Tables: company_executives, company_peers, share_float, market_cap_history,
 *         mergers_acquisitions, institutional_holders
 */
import type { DataPlatClient } from '../client.js';
import type { CompanyExecutive, CompanyPeer, ShareFloat, MarketCapHistory, MergerAcquisition, InstitutionalHolder } from '../types.js';
/**
 * Get executive compensation for a company.
 */
export declare function getCompanyExecutives(client: DataPlatClient, ticker: string, year?: number): Promise<CompanyExecutive[]>;
/**
 * Get comparable/peer companies for a ticker.
 */
export declare function getCompanyPeers(client: DataPlatClient, ticker: string): Promise<CompanyPeer[]>;
/**
 * Get share float history for a ticker.
 * FMP only provides current snapshot, so table accretes history over time.
 */
export declare function getShareFloat(client: DataPlatClient, ticker: string, limit?: number): Promise<ShareFloat[]>;
/**
 * Get latest share float snapshot for a ticker.
 */
export declare function getLatestShareFloat(client: DataPlatClient, ticker: string): Promise<ShareFloat | null>;
/**
 * Get daily market cap history for a ticker.
 */
export declare function getMarketCapHistory(client: DataPlatClient, ticker: string, start?: string, end?: string): Promise<MarketCapHistory[]>;
/**
 * Get M&A events involving a company (as acquirer or target).
 */
export declare function getMergersAcquisitions(client: DataPlatClient, ticker: string, limit?: number): Promise<MergerAcquisition[]>;
/**
 * Search M&A events by company name.
 */
export declare function searchMergersAcquisitions(client: DataPlatClient, query: string, limit?: number): Promise<MergerAcquisition[]>;
/**
 * Get row-level 13D/13G beneficial ownership filings for a ticker.
 * These are individual institutional holder filings, not summary data.
 *
 * Note: Voting/dispositive power fields are stored as Int64 in ClickHouse.
 * Values may exceed Number.MAX_SAFE_INTEGER for large holders. For precision-
 * critical applications, consider using BigInt or string representation.
 */
export declare function getInstitutionalHolders13DG(client: DataPlatClient, ticker: string, limit?: number): Promise<InstitutionalHolder[]>;
/**
 * Get 13D/13G filings for a specific reporting person across all companies.
 */
export declare function getInstitutionalHolderFilings(client: DataPlatClient, reporterName: string, limit?: number): Promise<InstitutionalHolder[]>;
//# sourceMappingURL=company.d.ts.map