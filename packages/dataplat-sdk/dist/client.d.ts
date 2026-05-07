import type { ClickHouseConfig, QueryResult, SchemaColumn } from './types.js';
export declare class DataPlatClient {
    private readonly baseUrl;
    private readonly authHeader;
    private readonly database;
    constructor(config: ClickHouseConfig);
    /**
     * Execute a read-only SQL query against ClickHouse.
     * Returns typed rows parsed from JSONEachRow format.
     */
    query<T = Record<string, unknown>>(sql: string): Promise<QueryResult<T>>;
    /**
     * Get schema for all user tables in the database.
     */
    getSchema(): Promise<SchemaColumn[]>;
    /**
     * Health check — returns true if ClickHouse responds.
     */
    ping(): Promise<boolean>;
}
//# sourceMappingURL=client.d.ts.map