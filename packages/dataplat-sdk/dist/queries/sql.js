/**
 * Execute an arbitrary read-only SQL query.
 * The client enforces read-only validation — only SELECT/WITH/EXPLAIN allowed.
 */
export async function rawQuery(client, sql) {
    return client.query(sql);
}
/** Get schema for all tables in the database. */
export async function getSchema(client) {
    return client.getSchema();
}
//# sourceMappingURL=sql.js.map