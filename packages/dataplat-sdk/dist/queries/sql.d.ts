import type { DataPlatClient } from '../client.js';
import type { QueryResult, SchemaColumn } from '../types.js';
/**
 * Execute an arbitrary read-only SQL query.
 * The client enforces read-only validation — only SELECT/WITH/EXPLAIN allowed.
 */
export declare function rawQuery<T = Record<string, unknown>>(client: DataPlatClient, sql: string): Promise<QueryResult<T>>;
/** Get schema for all tables in the database. */
export declare function getSchema(client: DataPlatClient): Promise<SchemaColumn[]>;
//# sourceMappingURL=sql.d.ts.map