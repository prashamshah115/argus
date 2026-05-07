import type { DataPlatClient } from '../client.js';
import type { OptionChain, IVSurfacePoint, GreeksSnapshot, OIProfilePoint, VolumeProfilePoint, OptionChainParams, OptionSurfaceParams, PutCall, FlowSurfaceResult, FlowSurfaceParams } from '../types.js';
/** Full option chain for one underlying + expiration. */
export declare function getOptionChain(client: DataPlatClient, params: OptionChainParams): Promise<OptionChain>;
/** Available expiration dates for an underlying. */
export declare function getExpirations(client: DataPlatClient, underlying: string, snapshotDate?: string): Promise<string[]>;
/** IV surface data: IV by strike × expiration. */
export declare function getIVSurface(client: DataPlatClient, params: OptionSurfaceParams): Promise<IVSurfacePoint[]>;
/** IV skew: IV vs strike for a single expiration. */
export declare function getIVSkew(client: DataPlatClient, params: OptionChainParams): Promise<IVSurfacePoint[]>;
/** Full greeks snapshot for one expiration. */
export declare function getGreeksSnapshot(client: DataPlatClient, params: OptionChainParams): Promise<GreeksSnapshot[]>;
/** IV history for a single contract over time. */
export declare function getIVHistory(client: DataPlatClient, underlying: string, strike: number, expiration: string, putCall: PutCall): Promise<{
    date: string;
    impliedVol: number;
}[]>;
/** Open interest by strike — calls vs puts. */
export declare function getOpenInterestProfile(client: DataPlatClient, params: OptionChainParams): Promise<OIProfilePoint[]>;
/** Volume by strike — calls vs puts. */
export declare function getVolumeProfile(client: DataPlatClient, params: OptionChainParams): Promise<VolumeProfilePoint[]>;
/** Get the latest trade date for flow data. */
export declare function getLatestTradeDate(client: DataPlatClient, underlying: string): Promise<string | null>;
/** Flow surface: net directional positioning by strike × expiration. */
export declare function getFlowSurface(client: DataPlatClient, params: FlowSurfaceParams): Promise<FlowSurfaceResult>;
//# sourceMappingURL=options.d.ts.map