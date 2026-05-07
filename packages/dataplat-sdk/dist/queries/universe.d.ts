import type { DataPlatClient } from '../client.js';
import type { UniverseEntry, UniverseFilters, SectorSummary } from '../types.js';
export declare function getUniverse(client: DataPlatClient, filters?: UniverseFilters): Promise<UniverseEntry[]>;
export declare function searchTickers(client: DataPlatClient, query: string, limit?: number): Promise<UniverseEntry[]>;
export declare function getTicker(client: DataPlatClient, ticker: string): Promise<UniverseEntry | null>;
export declare function getSectors(client: DataPlatClient): Promise<SectorSummary[]>;
export declare function getTickersBySector(client: DataPlatClient, sector: string): Promise<UniverseEntry[]>;
//# sourceMappingURL=universe.d.ts.map