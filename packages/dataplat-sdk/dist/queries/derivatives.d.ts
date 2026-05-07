/**
 * Derivatives analytics: IV percentile, put/call ratio, GEX, skew, term structure.
 * All computed from the option_chains table via ClickHouse aggregations.
 */
import type { DataPlatClient } from '../client.js';
export interface ATMIVPoint {
    date: string;
    iv: number;
}
export interface IVGauge {
    currentIV: number;
    percentileRank: number;
    min1Y: number;
    max1Y: number;
    avg1Y: number;
}
export interface PutCallRatioPoint {
    date: string;
    putVolume: number;
    callVolume: number;
    ratio: number;
}
export interface GEXPoint {
    strike: number;
    netGamma: number;
    callGamma: number;
    putGamma: number;
}
export interface TermStructurePoint {
    expiration: string;
    dte: number;
    iv: number;
}
export interface SkewPoint {
    date: string;
    putIV25d: number;
    callIV25d: number;
    skew: number;
}
export interface OIWallPoint {
    strike: number;
    callOI: number;
    putOI: number;
    totalOI: number;
}
/** ATM 30-DTE implied vol per day — for IV time series and percentile gauge. */
export declare function getATMIVHistory(client: DataPlatClient, underlying: string, days?: number): Promise<ATMIVPoint[]>;
/** Current ATM IV with 1Y percentile rank, min, max, avg. */
export declare function getIVGauge(client: DataPlatClient, underlying: string): Promise<IVGauge | null>;
/** Daily put/call volume ratio. */
export declare function getPutCallRatio(client: DataPlatClient, underlying: string, days?: number): Promise<PutCallRatioPoint[]>;
/** Net gamma exposure by strike — market maker positioning. */
export declare function getGEX(client: DataPlatClient, underlying: string, snapshotDate?: string): Promise<GEXPoint[]>;
/** ATM IV per expiration — the volatility curve. */
export declare function getIVTermStructure(client: DataPlatClient, underlying: string, snapshotDate?: string): Promise<TermStructurePoint[]>;
/** 25-delta skew: OTM put IV minus OTM call IV over time. */
export declare function getSkewHistory(client: DataPlatClient, underlying: string, days?: number): Promise<SkewPoint[]>;
export interface UnusualContract {
    underlying: string;
    expiration: string;
    strike: number;
    putCall: 'call' | 'put';
    volume: number;
    openInterest: number;
    avgVolume20d: number;
    volRatio: number;
    impliedVol: number;
    delta: number;
    bid: number;
    ask: number;
    underlyingPrice: number | null;
    dte: number;
}
/** Contracts with volume significantly above 20-day average. */
export declare function getUnusualActivity(client: DataPlatClient, underlying: string, minVolRatio?: number, minVolume?: number, limit?: number): Promise<UnusualContract[]>;
/** Contracts where volume exceeds open interest (new positions). */
export declare function getVolumeGtOI(client: DataPlatClient, underlying: string, minVolume?: number, limit?: number): Promise<UnusualContract[]>;
export interface ChainRow {
    strike: number;
    callBid: number;
    callAsk: number;
    callLast: number | null;
    callVolume: number;
    callOI: number;
    callIV: number;
    callDelta: number;
    callAvgVol: number;
    putBid: number;
    putAsk: number;
    putLast: number | null;
    putVolume: number;
    putOI: number;
    putIV: number;
    putDelta: number;
    putAvgVol: number;
}
/** Full chain for one expiration with historical volume averages for flagging. */
export declare function getChainTable(client: DataPlatClient, underlying: string, expiration: string): Promise<ChainRow[]>;
export interface HVvsIVPoint {
    date: string;
    hv30: number;
    iv30: number;
}
/** 30-day realized vol (from OHLCV) vs 30-day ATM IV (from options). */
export declare function getHVvsIV(client: DataPlatClient, underlying: string, days?: number): Promise<HVvsIVPoint[]>;
/** Largest open interest clusters by strike — support/resistance levels. */
export declare function getOIWalls(client: DataPlatClient, underlying: string, snapshotDate?: string): Promise<OIWallPoint[]>;
//# sourceMappingURL=derivatives.d.ts.map