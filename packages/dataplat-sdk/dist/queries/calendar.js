// ── Helpers ────────────────────────────────────────────────────────
function dateFilter(col, start, end) {
    const parts = [];
    if (start)
        parts.push(`${col} >= '${start}'`);
    if (end)
        parts.push(`${col} <= '${end}'`);
    return parts.length > 0 ? parts.join(' AND ') : '';
}
function whereClause(...conditions) {
    const valid = conditions.filter(Boolean);
    return valid.length > 0 ? `WHERE ${valid.join(' AND ')}` : '';
}
// ── Earnings Calendar ──────────────────────────────────────────────
function mapEarnings(r) {
    return {
        ticker: r.ticker,
        reportDate: r.report_date,
        epsActual: r.eps_actual,
        epsEstimated: r.eps_estimated,
        revenueActual: r.revenue_actual,
        revenueEstimated: r.revenue_estimated,
        lastUpdated: r.last_updated,
    };
}
/**
 * Get earnings calendar for a ticker.
 */
export async function getEarningsCalendar(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT
      ticker, toString(report_date) AS report_date,
      eps_actual, eps_estimated,
      revenue_actual, revenue_estimated,
      toString(last_updated) AS last_updated
    FROM earnings_calendar FINAL
    ${whereClause(`ticker = '${esc}'`, dateFilter('report_date', params?.start, params?.end))}
    ORDER BY report_date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapEarnings);
}
/**
 * Get earnings calendar for a date range (all tickers).
 */
export async function getEarningsCalendarByDate(client, params) {
    const sql = `
    SELECT
      ticker, toString(report_date) AS report_date,
      eps_actual, eps_estimated,
      revenue_actual, revenue_estimated,
      toString(last_updated) AS last_updated
    FROM earnings_calendar FINAL
    ${whereClause(dateFilter('report_date', params.start, params.end))}
    ORDER BY report_date, ticker
  `;
    const result = await client.query(sql);
    return result.rows.map(mapEarnings);
}
/**
 * Get upcoming earnings for next N days.
 */
export async function getUpcomingEarnings(client, days = 14, tickers) {
    const tickerFilter = tickers && tickers.length > 0
        ? `ticker IN (${tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ')})`
        : '';
    // Compute days_until in a CTE first, then stringify report_date. Putting
    // both in the same SELECT triggers ClickHouse 25 to substitute the String
    // alias into the date arithmetic and error out.
    const sql = `
    WITH src AS (
      SELECT ticker, report_date, eps_estimated, revenue_estimated,
        toInt32(report_date - today()) AS days_until
      FROM earnings_calendar FINAL
      ${whereClause(`report_date >= today()`, `report_date <= today() + ${days}`, tickerFilter)}
    )
    SELECT ticker, toString(report_date) AS report_date,
           eps_estimated, revenue_estimated, days_until
    FROM src
    ORDER BY report_date, ticker
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        ticker: r.ticker,
        reportDate: r.report_date,
        epsEstimated: r.eps_estimated,
        revenueEstimated: r.revenue_estimated,
        daysUntil: r.days_until,
    }));
}
// ── Earnings Surprises ─────────────────────────────────────────────
function mapSurprise(r) {
    return {
        ticker: r.ticker,
        reportDate: r.report_date,
        epsActual: r.eps_actual,
        epsEstimated: r.eps_estimated,
        epsSurprise: r.eps_surprise,
        epsSurprisePct: r.eps_surprise_pct,
        revenueActual: r.revenue_actual,
        revenueEstimated: r.revenue_estimated,
        revenueSurprise: r.revenue_surprise,
        revenueSurprisePct: r.revenue_surprise_pct,
    };
}
/**
 * Get earnings surprises for a ticker.
 */
export async function getEarningsSurprises(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const limit = params?.limit ?? 20;
    const sql = `
    SELECT
      ticker, toString(report_date) AS report_date,
      eps_actual, eps_estimated,
      eps_actual - eps_estimated AS eps_surprise,
      CASE WHEN eps_estimated != 0
        THEN round((eps_actual - eps_estimated) / abs(eps_estimated) * 100, 2)
        ELSE NULL END AS eps_surprise_pct,
      revenue_actual, revenue_estimated,
      revenue_actual - revenue_estimated AS revenue_surprise,
      CASE WHEN revenue_estimated != 0
        THEN round((revenue_actual - revenue_estimated) / revenue_estimated * 100, 2)
        ELSE NULL END AS revenue_surprise_pct
    FROM earnings_calendar FINAL
    ${whereClause(`ticker = '${esc}'`, `eps_actual IS NOT NULL`, `eps_estimated IS NOT NULL`, dateFilter('report_date', params?.start, params?.end))}
    ORDER BY report_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapSurprise);
}
/**
 * Get recent earnings beats/misses.
 */
export async function getRecentEarningsSurprises(client, days = 30, type = 'all', limit = 50) {
    const surpriseFilter = type === 'beat'
        ? 'eps_actual > eps_estimated'
        : type === 'miss'
            ? 'eps_actual < eps_estimated'
            : '1 = 1';
    const sql = `
    SELECT
      ticker, toString(report_date) AS report_date,
      eps_actual, eps_estimated,
      eps_actual - eps_estimated AS eps_surprise,
      CASE WHEN eps_estimated != 0
        THEN round((eps_actual - eps_estimated) / abs(eps_estimated) * 100, 2)
        ELSE NULL END AS eps_surprise_pct,
      revenue_actual, revenue_estimated,
      revenue_actual - revenue_estimated AS revenue_surprise,
      CASE WHEN revenue_estimated != 0
        THEN round((revenue_actual - revenue_estimated) / revenue_estimated * 100, 2)
        ELSE NULL END AS revenue_surprise_pct
    FROM earnings_calendar FINAL
    WHERE report_date >= today() - ${days}
      AND eps_actual IS NOT NULL
      AND eps_estimated IS NOT NULL
      AND ${surpriseFilter}
    ORDER BY report_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapSurprise);
}
/**
 * Get earnings beat/miss stats for a ticker.
 */
export async function getEarningsStats(client, ticker, years = 5) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    WITH data AS (
      SELECT
        ticker,
        eps_actual,
        eps_estimated,
        CASE WHEN eps_estimated != 0
          THEN (eps_actual - eps_estimated) / abs(eps_estimated) * 100
          ELSE NULL END AS surprise_pct
      FROM earnings_calendar FINAL
      WHERE ticker = '${esc}'
        AND report_date >= today() - INTERVAL ${years} YEAR
        AND eps_actual IS NOT NULL
        AND eps_estimated IS NOT NULL
    )
    SELECT
      ticker,
      count() AS total_reports,
      countIf(eps_actual > eps_estimated) AS beat_count,
      countIf(eps_actual < eps_estimated) AS miss_count,
      countIf(eps_actual = eps_estimated) AS meet_count,
      round(countIf(eps_actual > eps_estimated) / count() * 100, 1) AS beat_rate,
      round(avg(surprise_pct), 2) AS avg_surprise_pct
    FROM data
    GROUP BY ticker
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    if (!row)
        return null;
    return {
        ticker: row.ticker,
        totalReports: row.total_reports,
        beatCount: row.beat_count,
        missCount: row.miss_count,
        meetCount: row.meet_count,
        beatRate: row.beat_rate,
        avgSurprisePct: row.avg_surprise_pct,
    };
}
// ── This Week's Earnings ───────────────────────────────────────────
/**
 * Get earnings for the current week.
 */
export async function getThisWeekEarnings(client) {
    const sql = `
    SELECT
      ticker, toString(report_date) AS report_date,
      eps_actual, eps_estimated,
      revenue_actual, revenue_estimated,
      toString(last_updated) AS last_updated
    FROM earnings_calendar FINAL
    WHERE report_date >= toMonday(today())
      AND report_date < toMonday(today()) + 7
    ORDER BY report_date, ticker
  `;
    const result = await client.query(sql);
    return result.rows.map(mapEarnings);
}
//# sourceMappingURL=calendar.js.map