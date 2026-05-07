// ── Queries ────────────────────────────────────────────────────────
// v_market_breadth / v_52w_* in migration 016 read from `ohlcv_daily_mv`,
// which is empty in v2 because `ohlcv_minute` has no writer yet. The
// FMP daily data lives in `v_ohlcv_daily_combined`. We compute the same
// signals inline here so the dashboards work without re-applying DDL.
// (Migration 016 has been updated to match for fresh installs.)
export async function getMarketBreadth(client) {
    const result = await client.query(`
    WITH ranked AS (
      SELECT ticker, close, day,
        row_number() OVER (PARTITION BY ticker ORDER BY day DESC) AS rn
      FROM v_ohlcv_daily_combined
      WHERE day >= today() - 7
    ),
    prices AS (
      SELECT
        l1.ticker,
        round((l1.close - l2.close) / l2.close * 100, 2) AS change_pct
      FROM ranked l1
      JOIN ranked l2 ON l1.ticker = l2.ticker AND l1.rn = 1 AND l2.rn = 2
      WHERE l2.close > 0
    )
    SELECT
      countIf(change_pct > 0) AS advancers,
      countIf(change_pct < 0) AS decliners,
      countIf(change_pct = 0) AS unchanged,
      count() AS total,
      round(avg(change_pct), 2) AS avg_change,
      round(median(change_pct), 2) AS median_change
    FROM prices
  `);
    const row = result.rows[0];
    if (!row)
        return { advancers: 0, decliners: 0, unchanged: 0, total: 0, avgChange: 0, medianChange: 0 };
    return {
        advancers: row.advancers,
        decliners: row.decliners,
        unchanged: row.unchanged,
        total: row.total,
        avgChange: row.avg_change,
        medianChange: row.median_change,
    };
}
export async function get52WeekHighLowCounts(client) {
    const result = await client.query(`
    WITH latest AS (
      SELECT ticker, close FROM v_ohlcv_daily_combined
      WHERE day = (SELECT max(day) FROM v_ohlcv_daily_combined WHERE day >= today() - 5)
    ),
    yr AS (
      SELECT ticker, max(close) AS hi52, min(close) AS lo52
      FROM v_ohlcv_daily_combined
      WHERE day >= today() - 252 AND day < today() - 1
      GROUP BY ticker
    )
    SELECT
      countIf(l.close >= y.hi52) AS new_highs,
      countIf(l.close <= y.lo52) AS new_lows,
      count() AS total
    FROM latest l
    JOIN yr y ON l.ticker = y.ticker
  `);
    const row = result.rows[0];
    if (!row)
        return { newHighs: 0, newLows: 0, total: 0 };
    return { newHighs: row.new_highs, newLows: row.new_lows, total: row.total };
}
const HILO_BASE = `
  WITH latest AS (
    SELECT ticker,
      argMax(close, day) AS close,
      argMax(toFloat64(volume), day) AS volume
    FROM v_ohlcv_daily_combined
    WHERE day >= today() - 5
    GROUP BY ticker
  ),
  prev AS (
    SELECT ticker, argMax(close, day) AS prev_close
    FROM v_ohlcv_daily_combined
    WHERE day >= today() - 10 AND day < (SELECT max(day) FROM v_ohlcv_daily_combined WHERE day >= today() - 5)
    GROUP BY ticker
  ),
  yr AS (
    SELECT ticker, max(close) AS hi52, min(close) AS lo52
    FROM v_ohlcv_daily_combined
    WHERE day >= today() - 252 AND day < today() - 1
    GROUP BY ticker
  )
`;
export async function get52WeekHighs(client, limit = 25) {
    const result = await client.query(`
    ${HILO_BASE}
    SELECT
      l.ticker AS ticker,
      coalesce(u.name, '') AS name,
      l.close,
      round((l.close - p.prev_close) / p.prev_close * 100, 2) AS change_pct,
      l.volume
    FROM latest l
    JOIN yr y ON l.ticker = y.ticker
    LEFT JOIN prev p ON l.ticker = p.ticker
    LEFT JOIN (SELECT ticker, name FROM universe FINAL) u ON l.ticker = u.ticker
    WHERE l.close >= y.hi52 AND u.name != ''
    ORDER BY change_pct DESC
    LIMIT ${limit}
  `);
    return result.rows.map((r) => ({
        ticker: r.ticker, name: r.name, close: r.close,
        changePct: r.change_pct, volume: r.volume,
    }));
}
export async function get52WeekLows(client, limit = 25) {
    const result = await client.query(`
    ${HILO_BASE}
    SELECT
      l.ticker AS ticker,
      coalesce(u.name, '') AS name,
      l.close,
      round((l.close - p.prev_close) / p.prev_close * 100, 2) AS change_pct,
      l.volume
    FROM latest l
    JOIN yr y ON l.ticker = y.ticker
    LEFT JOIN prev p ON l.ticker = p.ticker
    LEFT JOIN (SELECT ticker, name FROM universe FINAL) u ON l.ticker = u.ticker
    WHERE l.close <= y.lo52 AND u.name != ''
    ORDER BY change_pct ASC
    LIMIT ${limit}
  `);
    return result.rows.map((r) => ({
        ticker: r.ticker, name: r.name, close: r.close,
        changePct: r.change_pct, volume: r.volume,
    }));
}
export async function getDividendChanges(client, limit = 30) {
    const result = await client.query(`SELECT ticker, name, prev_amount, latest_amount, change_pct, CAST(ex_date AS String) as ex_date FROM v_dividend_changes ORDER BY abs(change_pct) DESC LIMIT ${limit}`);
    return result.rows.map((r) => ({
        ticker: r.ticker, name: r.name,
        prevAmount: r.prev_amount, latestAmount: r.latest_amount,
        changePct: r.change_pct, exDate: r.ex_date,
    }));
}
export async function getNotableInsiderBuys(client, limit = 5) {
    const result = await client.query(`SELECT ticker, name, title, shares, price, value, CAST(filed_date AS String) as filed_date FROM v_notable_insider_buys ORDER BY value DESC LIMIT ${limit}`);
    return result.rows.map((r) => ({
        ticker: r.ticker, name: r.name, title: r.title,
        shares: r.shares, price: r.price, value: r.value,
        filedDate: r.filed_date,
    }));
}
export async function getUpcomingDividends(client, limit = 8) {
    const result = await client.query(`SELECT ticker, name, cash_amount, CAST(ex_date AS String) as ex_date FROM v_upcoming_dividends ORDER BY cash_amount DESC LIMIT ${limit}`);
    return result.rows.map((r) => ({
        ticker: r.ticker, name: r.name,
        amount: r.cash_amount, exDate: r.ex_date,
    }));
}
//# sourceMappingURL=signals.js.map