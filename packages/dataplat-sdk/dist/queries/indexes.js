/**
 * Valid intraday intervals for indexes.
 * NOTE: 4h is NOT supported for indexes (FMP returns HTTP 402 on Premium tier).
 * Crypto and forex have 4h, indexes do not.
 */
const VALID_INDEX_INTERVALS = [
    '1m', '5m', '15m', '30m', '1h',
];
function validateInterval(interval) {
    if (!VALID_INDEX_INTERVALS.includes(interval)) {
        throw new Error(`Invalid index intraday interval: ${interval}. Valid: ${VALID_INDEX_INTERVALS.join(', ')}. Note: 4h is not available for indexes.`);
    }
}
function escSymbol(s) {
    return s.replace(/'/g, "\\'");
}
function dateFilter(col, start, end) {
    const parts = [];
    if (start)
        parts.push(`${col} >= '${start}'`);
    if (end)
        parts.push(`${col} <= '${end}'`);
    return parts.length > 0 ? `AND ${parts.join(' AND ')}` : '';
}
/**
 * Get daily index OHLCV for a single symbol.
 */
export async function getIndexDaily(client, params) {
    const symbolWhere = `symbol = '${escSymbol(params.symbol)}'`;
    const dateClause = dateFilter('date', params.start, params.end);
    const sql = `
    SELECT
      symbol,
      toString(date) AS date,
      open, high, low, close, volume,
      vwap, change, change_percent
    FROM indexes_ohlcv_daily
    WHERE ${symbolWhere} ${dateClause}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        symbol: r.symbol,
        date: r.date,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume,
        vwap: r.vwap,
        change: r.change,
        changePercent: r.change_percent,
    }));
}
/**
 * Get daily index OHLCV for multiple symbols.
 */
export async function getIndexDailyMulti(client, symbols, start, end) {
    if (symbols.length === 0)
        return [];
    const symbolList = symbols.map((s) => `'${escSymbol(s)}'`).join(', ');
    const dateClause = dateFilter('date', start, end);
    const sql = `
    SELECT
      symbol,
      toString(date) AS date,
      open, high, low, close, volume,
      vwap, change, change_percent
    FROM indexes_ohlcv_daily
    WHERE symbol IN (${symbolList}) ${dateClause}
    ORDER BY symbol, date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        symbol: r.symbol,
        date: r.date,
        open: r.open,
        high: r.high,
        low: r.low,
        close: r.close,
        volume: r.volume,
        vwap: r.vwap,
        change: r.change,
        changePercent: r.change_percent,
    }));
}
/**
 * Get intraday index OHLCV for a single symbol and interval.
 * Valid intervals: 1m, 5m, 15m, 30m, 1h
 * NOTE: 4h is NOT supported for indexes (FMP returns HTTP 402).
 */
export async function getIndexIntraday(client, params) {
    validateInterval(params.interval);
    const symbolWhere = `symbol = '${escSymbol(params.symbol)}'`;
    const intervalWhere = `interval = '${params.interval}'`;
    const dateClause = dateFilter('timestamp', params.start, params.end);
    const sql = `
    SELECT
      symbol,
      interval,
      toString(timestamp) AS timestamp,
      open, high, low, close, volume
    FROM indexes_ohlcv_intraday
    WHERE ${symbolWhere} AND ${intervalWhere} ${dateClause}
    ORDER BY timestamp
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Get latest index price (most recent daily bar).
 */
export async function getIndexLatest(client, symbol) {
    const sql = `
    SELECT
      symbol,
      toString(date) AS date,
      open, high, low, close, volume,
      vwap, change, change_percent
    FROM indexes_ohlcv_daily
    WHERE symbol = '${escSymbol(symbol)}'
    ORDER BY date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        symbol: row.symbol,
        date: row.date,
        open: row.open,
        high: row.high,
        low: row.low,
        close: row.close,
        volume: row.volume,
        vwap: row.vwap,
        change: row.change,
        changePercent: row.change_percent,
    };
}
/**
 * List all available index symbols in the database.
 */
export async function getIndexSymbols(client) {
    const sql = `
    SELECT DISTINCT symbol
    FROM indexes_ohlcv_daily
    ORDER BY symbol
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => r.symbol);
}
//# sourceMappingURL=indexes.js.map