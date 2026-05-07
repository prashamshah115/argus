/** Maps interval to the source table + bucketing strategy. */
function intervalConfig(interval) {
    switch (interval) {
        case '1m': return { table: 'ohlcv', timeCol: 'timestamp', aggregate: false };
        case '5m': return { table: 'ohlcv_5min_mv', timeCol: 'bucket', aggregate: false };
        case '15m': return { table: 'ohlcv_15min_mv', timeCol: 'bucket', aggregate: false };
        case '1h': return { table: 'ohlcv_1h_mv', timeCol: 'bucket', aggregate: false };
        case '1d': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: false };
        // On-the-fly aggregations from ohlcv_daily_combined.
        case '1w': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: 'toMonday(day)' };
        case '1mo': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: 'toStartOfMonth(day)' };
        case '3mo': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: 'toStartOfQuarter(day)' };
        case '1y': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: 'toStartOfYear(day)' };
        case '5y': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: 'toStartOfInterval(day, INTERVAL 5 YEAR)' };
        case 'max': return { table: 'ohlcv_daily_combined', timeCol: 'day', aggregate: true,
            bucketExpr: "toDate('1970-01-01')" };
    }
}
/** Volume column name differs between base table (ohlcv 1-min) and MVs/daily. */
function volumeCol(interval) {
    return interval === '1m' ? 'toFloat64(volume)' : 'toFloat64(volume)';
}
function aggregatedSelect(cfg, whereClause, groupKey) {
    // Aggregating from ohlcv_daily_combined — uses `volume` and `day`.
    return `
    SELECT
      ticker,
      toString(${cfg.bucketExpr}) AS time,
      argMin(open, day)                  AS open,
      max(high)                          AS high,
      min(low)                           AS low,
      argMax(close, day)                 AS close,
      sum(toFloat64(volume))       AS volume,
      NULL                               AS vwap,
      NULL                               AS transactions
    FROM ${cfg.table}
    WHERE ${whereClause}
    GROUP BY ${groupKey}, ${cfg.bucketExpr}
    ORDER BY ${groupKey === 'ticker' ? 'ticker, ' : ''}${cfg.bucketExpr}
  `;
}
function escTicker(t) {
    return t.replace(/'/g, "\\'");
}
function tickerList(tickers) {
    return tickers.map((t) => `'${escTicker(t)}'`).join(', ');
}
function dateFilter(timeCol, start, end) {
    const parts = [];
    if (start)
        parts.push(`${timeCol} >= '${start}'`);
    if (end)
        parts.push(`${timeCol} <= '${end}'`);
    return parts.length > 0 ? `AND ${parts.join(' AND ')}` : '';
}
export async function getOHLCV(client, params) {
    const cfg = intervalConfig(params.interval);
    const tickerWhere = `ticker = '${escTicker(params.ticker)}'`;
    const dateClause = dateFilter(cfg.timeCol, params.start, params.end);
    let sql;
    if (cfg.aggregate) {
        const where = `${tickerWhere}${dateClause ? ' ' + dateClause : ''}`;
        sql = aggregatedSelect(cfg, where, 'ticker');
    }
    else {
        const volCol = volumeCol(params.interval);
        sql = `
      SELECT
        ticker,
        toString(${cfg.timeCol}) AS time,
        open, high, low, close,
        ${volCol} AS volume,
        vwap,
        transactions
      FROM ${cfg.table}
      WHERE ${tickerWhere}
        ${dateClause}
      ORDER BY ${cfg.timeCol}
    `;
    }
    const result = await client.query(sql);
    return result.rows;
}
export async function getOHLCVMulti(client, params) {
    if (params.tickers.length === 0)
        return [];
    const cfg = intervalConfig(params.interval);
    const tickerWhere = `ticker IN (${tickerList(params.tickers)})`;
    const dateClause = dateFilter(cfg.timeCol, params.start, params.end);
    let sql;
    if (cfg.aggregate) {
        const where = `${tickerWhere}${dateClause ? ' ' + dateClause : ''}`;
        sql = aggregatedSelect(cfg, where, 'ticker');
    }
    else {
        const volCol = volumeCol(params.interval);
        sql = `
      SELECT
        ticker,
        toString(${cfg.timeCol}) AS time,
        open, high, low, close,
        ${volCol} AS volume,
        vwap,
        transactions
      FROM ${cfg.table}
      WHERE ${tickerWhere}
        ${dateClause}
      ORDER BY ticker, ${cfg.timeCol}
    `;
    }
    const result = await client.query(sql);
    return result.rows;
}
export async function getReturns(client, tickers, start, end) {
    if (tickers.length === 0)
        return [];
    const sql = `
    SELECT
      ticker,
      argMin(close, day) AS startPrice,
      argMax(close, day) AS endPrice,
      (argMax(close, day) - argMin(close, day)) / argMin(close, day) * 100 AS returnPct
    FROM ohlcv_daily_combined
    WHERE ticker IN (${tickerList(tickers)})
      AND day >= '${start}'
      AND day <= '${end}'
    GROUP BY ticker
    ORDER BY returnPct DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
export async function getLatestPrices(client, tickers) {
    if (tickers.length === 0)
        return [];
    const sql = `
    WITH latest AS (
      SELECT
        ticker,
        day AS date,
        close,
        toFloat64(volume) AS volume,
        row_number() OVER (PARTITION BY ticker ORDER BY day DESC) AS rn
      FROM ohlcv_daily_combined
      WHERE ticker IN (${tickerList(tickers)})
      ORDER BY day DESC
    )
    SELECT
      l1.ticker,
      toString(l1.date) AS date,
      l1.close,
      l2.close AS prevClose,
      CASE WHEN l2.close > 0
        THEN (l1.close - l2.close) / l2.close * 100
        ELSE 0
      END AS changePct,
      l1.volume
    FROM latest l1
    LEFT JOIN latest l2 ON l1.ticker = l2.ticker AND l2.rn = 2
    WHERE l1.rn = 1
    ORDER BY l1.ticker
  `;
    const result = await client.query(sql);
    return result.rows;
}
//# sourceMappingURL=ohlcv.js.map