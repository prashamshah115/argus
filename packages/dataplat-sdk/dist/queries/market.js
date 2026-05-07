// ── Sector resolution ──────────────────────────────────────────────
// FMP populates `sector` directly with human-readable names (Healthcare,
// Technology, Financials, etc.). The legacy SIC-prefix mapping is dead
// in v2 — sic_code is empty across the universe table.
const SECTOR_EXPR = `coalesce(sector, 'Other')`;
// ── Top Movers ─────────────────────────────────────────────────────
export async function getTopMovers(client, direction, limit = 10) {
    const order = direction === 'gainers' ? 'DESC' : 'ASC';
    const sql = `
    WITH latest AS (
      SELECT ticker, day, close, volume,
        lagInFrame(close) OVER (PARTITION BY ticker ORDER BY day) AS prev_close
      FROM ohlcv_daily_combined
      WHERE day >= today() - 7
    ),
    movers AS (
      SELECT 
        ticker,
        close,
        round((close - prev_close) / prev_close * 100, 2) AS changePct,
        toFloat64(volume) AS volume
      FROM latest
      WHERE day = (SELECT max(day) FROM ohlcv_daily_combined)
        AND prev_close > 0
      ORDER BY changePct ${order}
      LIMIT ${limit}
    )
    SELECT m.ticker, u.name, m.close, m.changePct, m.volume
    FROM movers m
    LEFT JOIN universe u ON m.ticker = u.ticker
    ORDER BY m.changePct ${order}
  `;
    const result = await client.query(sql);
    return result.rows;
}
// ── Most Active ────────────────────────────────────────────────────
export async function getMostActive(client, limit = 10) {
    const sql = `
    WITH latest AS (
      SELECT ticker, day, close, volume,
        lagInFrame(close) OVER (PARTITION BY ticker ORDER BY day) AS prev_close
      FROM ohlcv_daily_combined
      WHERE day >= today() - 7
    ),
    active AS (
      SELECT 
        ticker,
        close,
        round((close - prev_close) / prev_close * 100, 2) AS changePct,
        toFloat64(volume) AS volume
      FROM latest
      WHERE day = (SELECT max(day) FROM ohlcv_daily_combined)
        AND prev_close > 0
      ORDER BY volume DESC
      LIMIT ${limit}
    )
    SELECT a.ticker, u.name, a.close, a.changePct, a.volume
    FROM active a
    LEFT JOIN universe u ON a.ticker = u.ticker
    ORDER BY a.volume DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
// ── Sector Performance ─────────────────────────────────────────────
export async function getSectorPerformance(client, days = 7) {
    const sql = `
    WITH sector_map AS (
      SELECT ticker, ${SECTOR_EXPR} AS sector
      FROM universe FINAL
      WHERE sector IS NOT NULL AND sector != ''
    ),
    returns AS (
      SELECT ticker,
        argMax(close, day) AS last_close,
        argMin(close, day) AS first_close
      FROM ohlcv_daily_combined
      WHERE day >= today() - ${days}
      GROUP BY ticker
    )
    SELECT 
      s.sector,
      count() AS tickerCount,
      round(avg((r.last_close - r.first_close) / r.first_close * 100), 2) AS avgReturnPct
    FROM sector_map s
    JOIN returns r ON s.ticker = r.ticker
    WHERE r.first_close > 0
    GROUP BY s.sector
    ORDER BY avgReturnPct DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
// ── Mini Sparkline Data ────────────────────────────────────────────
/** Get last N days of close prices for sparkline rendering. */
export async function getSparkline(client, ticker, days = 30) {
    const sql = `
    SELECT toString(day) AS time, close
    FROM ohlcv_daily_combined
    WHERE ticker = '${ticker.replace(/'/g, "\\'")}'
      AND day >= today() - ${days}
    ORDER BY day
  `;
    const result = await client.query(sql);
    return result.rows;
}
/** All tickers with sector, market cap, and daily return — for treemap heatmap.
 *  minMarketCap filters out tiny tiles that would be unreadable (default ~$55B). */
export async function getTreemapData(client, minMarketCap = 55_000_000_000) {
    const sql = `
    WITH daily AS (
      SELECT ticker, day, close,
        lagInFrame(close) OVER (PARTITION BY ticker ORDER BY day) AS prev_close
      FROM ohlcv_daily_combined
      WHERE day >= today() - 7
    ),
    latest AS (
      SELECT ticker, close,
        round((close - prev_close) / prev_close * 100, 2) AS changePct
      FROM daily
      WHERE day = (SELECT max(day) FROM ohlcv_daily_combined)
        AND prev_close > 0
    )
    SELECT
      u.ticker,
      u.name,
      ${SECTOR_EXPR} AS sector,
      coalesce(u.market_cap, 0) AS marketCap,
      l.close,
      l.changePct
    FROM universe u FINAL
    JOIN latest l ON u.ticker = l.ticker
    WHERE u.sector IS NOT NULL AND u.sector != ''
      AND u.market_cap >= ${minMarketCap}
    ORDER BY marketCap DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
/** Weekly returns for a ticker over N weeks — for momentum bar chart. */
export async function getMomentumVelocity(client, ticker, weeks = 26) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    WITH weekly AS (
      SELECT
        toMonday(day) AS week_start,
        argMin(close, day) AS week_open,
        argMax(close, day) AS week_close
      FROM ohlcv_daily_combined
      WHERE ticker = '${esc}'
        AND day >= today() - (${weeks} * 7)
      GROUP BY week_start
      ORDER BY week_start
    )
    SELECT
      toString(week_start) AS date,
      round((week_close - week_open) / week_open * 100, 2) AS returnPct
    FROM weekly
    WHERE week_open > 0
    ORDER BY week_start
  `;
    const result = await client.query(sql);
    return result.rows;
}
/** Full screener data: universe + latest price + latest financials. */
export async function getScreenerData(client) {
    const sql = `
    WITH prices AS (
      SELECT ticker, day, close, volume,
        lagInFrame(close) OVER (PARTITION BY ticker ORDER BY day) AS prev_close
      FROM ohlcv_daily_combined
      WHERE day >= today() - 7
    ),
    latest_prices AS (
      SELECT ticker, close,
        round((close - prev_close) / prev_close * 100, 2) AS changePct,
        toFloat64(volume) AS volume
      FROM prices
      WHERE day = (SELECT max(day) FROM ohlcv_daily_combined)
        AND prev_close > 0
    ),
    latest_fins AS (
      SELECT
        ticker,
        argMax(revenue, period_end) AS revenue,
        argMax(net_income, period_end) AS netIncome,
        argMax(gross_profit, period_end) AS grossProfit,
        argMax(diluted_eps, period_end) AS eps
      FROM v_financials_merged
      WHERE fiscal_period = 'FY'
      GROUP BY ticker
    )
    SELECT
      u.ticker AS ticker,
      u.name AS name,
      ${SECTOR_EXPR} AS sector,
      u.exchange AS exchange,
      coalesce(u.market_cap, 0) AS marketCap,
      p.close,
      p.changePct,
      p.volume,
      f.revenue,
      f.netIncome,
      CASE WHEN f.revenue > 0 AND f.grossProfit IS NOT NULL THEN round(f.grossProfit / f.revenue * 100, 1) ELSE NULL END AS grossMargin,
      CASE WHEN f.revenue > 0 AND f.netIncome IS NOT NULL THEN round(f.netIncome / f.revenue * 100, 1) ELSE NULL END AS netMargin,
      CASE WHEN f.eps > 0 THEN round(p.close / f.eps, 1) ELSE NULL END AS pe
    FROM universe u FINAL
    JOIN latest_prices p ON u.ticker = p.ticker
    LEFT JOIN latest_fins f ON u.ticker = f.ticker
    WHERE u.sector IS NOT NULL AND u.sector != ''
    ORDER BY u.market_cap DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
export async function getCorrelationMatrix(client, tickers, days = 180) {
    if (tickers.length < 2)
        return [];
    const list = tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    WITH daily AS (
      SELECT ticker, day, close
      FROM ohlcv_daily_combined
      WHERE ticker IN (${list})
        AND day >= today() - ${days}
    )
    SELECT
      a.ticker AS tickerA,
      b.ticker AS tickerB,
      round(corr(a.close, b.close), 4) AS correlation
    FROM daily a
    JOIN daily b ON a.day = b.day
    WHERE a.ticker < b.ticker
    GROUP BY a.ticker, b.ticker
    ORDER BY a.ticker, b.ticker
  `;
    const result = await client.query(sql);
    return result.rows;
}
/** Multi-window returns for an arbitrary ticker basket. Tickers with no rows
 *  in ohlcv_daily_combined are silently absent from the result — the caller is
 *  expected to compare the response against the canonical request list and
 *  handle gaps in the UI. Used by the rotation page. */
export async function getRotationData(client, tickers, windows = [
    { label: '1w', days: 5 },
    { label: '1m', days: 21 },
    { label: '3m', days: 63 },
    { label: '6m', days: 126 },
    { label: '1y', days: 252 },
]) {
    if (tickers.length === 0 || windows.length === 0)
        return [];
    const tickerList = tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const windowTuples = windows
        .map((w) => `(${w.days},'${w.label.replace(/'/g, "\\'")}')`)
        .join(',');
    const lookback = Math.max(...windows.map((w) => w.days)) + 30;
    const sql = `
    WITH
      bars AS (
        SELECT ticker, day, close
        FROM ohlcv_daily_combined
        WHERE ticker IN (${tickerList})
          AND day >= today() - ${lookback}
      ),
      latest AS (
        SELECT ticker, max(day) AS end_day, argMax(close, day) AS end_close
        FROM bars
        GROUP BY ticker
      ),
      windows_def AS (
        SELECT arrayJoin([${windowTuples}]) AS w
      ),
      windows AS (
        SELECT w.1 AS window_days, w.2 AS window_label FROM windows_def
      ),
      start_closes AS (
        SELECT
          b.ticker AS ticker,
          w.window_days AS window_days,
          w.window_label AS window_label,
          argMin(b.close, b.day) AS start_close,
          min(b.day) AS start_day
        FROM bars b
        CROSS JOIN windows w
        INNER JOIN latest l ON l.ticker = b.ticker
        WHERE b.day >= l.end_day - w.window_days
        GROUP BY b.ticker, w.window_days, w.window_label
      )
    SELECT
      s.ticker AS ticker,
      s.window_label AS windowLabel,
      s.window_days AS windowDays,
      toString(l.end_day) AS endDay,
      l.end_close AS endClose,
      s.start_close AS startClose,
      toString(s.start_day) AS startDay,
      round((l.end_close - s.start_close) / s.start_close * 100, 2) AS returnPct
    FROM start_closes s
    INNER JOIN latest l ON l.ticker = s.ticker
    WHERE s.start_close > 0
    ORDER BY s.ticker, s.window_days
  `;
    const result = await client.query(sql);
    return result.rows;
}
/** Get sparklines for multiple tickers in one query. */
export async function getSparklines(client, tickers, days = 30) {
    if (tickers.length === 0)
        return {};
    const list = tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    SELECT ticker, toString(day) AS time, close
    FROM ohlcv_daily_combined
    WHERE ticker IN (${list})
      AND day >= today() - ${days}
    ORDER BY ticker, day
  `;
    const result = await client.query(sql);
    const grouped = {};
    for (const row of result.rows) {
        if (!grouped[row.ticker])
            grouped[row.ticker] = [];
        grouped[row.ticker].push({ time: row.time, close: row.close });
    }
    return grouped;
}
//# sourceMappingURL=market.js.map