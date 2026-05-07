/** Valid intraday intervals for crypto (includes 4h). */
const VALID_CRYPTO_INTERVALS = [
    '1m', '5m', '15m', '30m', '1h', '4h',
];
function validateInterval(interval) {
    if (!VALID_CRYPTO_INTERVALS.includes(interval)) {
        throw new Error(`Invalid crypto intraday interval: ${interval}. Valid: ${VALID_CRYPTO_INTERVALS.join(', ')}`);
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
 * Get daily crypto OHLCV for a single symbol.
 */
export async function getCryptoDaily(client, params) {
    const symbolWhere = `symbol = '${escSymbol(params.symbol)}'`;
    const dateClause = dateFilter('date', params.start, params.end);
    const sql = `
    SELECT
      symbol,
      toString(date) AS date,
      open, high, low, close, volume,
      vwap, change, change_percent
    FROM crypto_ohlcv_daily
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
 * Get daily crypto OHLCV for multiple symbols.
 */
export async function getCryptoDailyMulti(client, symbols, start, end) {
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
    FROM crypto_ohlcv_daily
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
 * Get intraday crypto OHLCV for a single symbol and interval.
 * Valid intervals: 1m, 5m, 15m, 30m, 1h, 4h
 */
export async function getCryptoIntraday(client, params) {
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
    FROM crypto_ohlcv_intraday
    WHERE ${symbolWhere} AND ${intervalWhere} ${dateClause}
    ORDER BY timestamp
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Get latest crypto price (most recent daily bar).
 */
export async function getCryptoLatest(client, symbol) {
    const sql = `
    SELECT
      symbol,
      toString(date) AS date,
      open, high, low, close, volume,
      vwap, change, change_percent
    FROM crypto_ohlcv_daily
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
 * List all available crypto symbols in the database.
 */
export async function getCryptoSymbols(client) {
    const sql = `
    SELECT DISTINCT symbol
    FROM crypto_ohlcv_daily
    ORDER BY symbol
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => r.symbol);
}
//# sourceMappingURL=crypto.js.map