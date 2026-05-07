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
const ACTION_MAP = {
    '1': 'upgrade',
    '2': 'downgrade',
    '3': 'maintain',
    '4': 'initiate',
    '5': 'reiterate',
    'upgrade': 'upgrade',
    'downgrade': 'downgrade',
    'maintain': 'maintain',
    'initiate': 'initiate',
    'reiterate': 'reiterate',
};
// ── Analyst Estimates ──────────────────────────────────────────────
function mapEstimate(r) {
    return {
        ticker: r.ticker,
        date: r.date,
        period: r.period,
        revenueLow: r.revenue_low,
        revenueHigh: r.revenue_high,
        revenueAvg: r.revenue_avg,
        ebitdaLow: r.ebitda_low,
        ebitdaHigh: r.ebitda_high,
        ebitdaAvg: r.ebitda_avg,
        ebitLow: r.ebit_low,
        ebitHigh: r.ebit_high,
        ebitAvg: r.ebit_avg,
        netIncomeLow: r.net_income_low,
        netIncomeHigh: r.net_income_high,
        netIncomeAvg: r.net_income_avg,
        epsLow: r.eps_low,
        epsHigh: r.eps_high,
        epsAvg: r.eps_avg,
        sgaLow: r.sga_low,
        sgaHigh: r.sga_high,
        sgaAvg: r.sga_avg,
        numAnalystsRevenue: r.num_analysts_revenue,
        numAnalystsEps: r.num_analysts_eps,
    };
}
/**
 * Get analyst estimates for a ticker.
 */
export async function getAnalystEstimates(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const conditions = [`ticker = '${esc}'`];
    if (params?.period)
        conditions.push(`period = '${params.period}'`);
    if (params?.start)
        conditions.push(`date >= '${params.start}'`);
    if (params?.end)
        conditions.push(`date <= '${params.end}'`);
    const sql = `
    SELECT
      ticker, toString(date) AS date, period,
      revenue_low, revenue_high, revenue_avg,
      ebitda_low, ebitda_high, ebitda_avg,
      ebit_low, ebit_high, ebit_avg,
      net_income_low, net_income_high, net_income_avg,
      eps_low, eps_high, eps_avg,
      sga_low, sga_high, sga_avg,
      num_analysts_revenue, num_analysts_eps
    FROM analyst_estimates FINAL
    ${whereClause(...conditions)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapEstimate);
}
/**
 * Get latest analyst estimates for a ticker.
 */
export async function getAnalystEstimatesLatest(client, ticker, period = 'annual') {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT
      ticker, toString(date) AS date, period,
      revenue_low, revenue_high, revenue_avg,
      ebitda_low, ebitda_high, ebitda_avg,
      ebit_low, ebit_high, ebit_avg,
      net_income_low, net_income_high, net_income_avg,
      eps_low, eps_high, eps_avg,
      sga_low, sga_high, sga_avg,
      num_analysts_revenue, num_analysts_eps
    FROM analyst_estimates FINAL
    WHERE ticker = '${esc}' AND period = '${period}'
    ORDER BY date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapEstimate(row) : null;
}
// ── Price Target Consensus ─────────────────────────────────────────
function mapPTConsensus(r) {
    return {
        ticker: r.ticker,
        snapshotDate: r.snapshot_date,
        targetHigh: r.target_high,
        targetLow: r.target_low,
        targetConsensus: r.target_consensus,
        targetMedian: r.target_median,
        lastMonthCount: r.last_month_count,
        lastMonthAvg: r.last_month_avg,
        lastQuarterCount: r.last_quarter_count,
        lastQuarterAvg: r.last_quarter_avg,
        lastYearCount: r.last_year_count,
        lastYearAvg: r.last_year_avg,
        allTimeCount: r.all_time_count,
        allTimeAvg: r.all_time_avg,
        publishers: r.publishers,
    };
}
/**
 * Get price target consensus for a ticker.
 */
export async function getPriceTargetConsensus(client, ticker) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT
      ticker, toString(snapshot_date) AS snapshot_date,
      target_high, target_low, target_consensus, target_median,
      last_month_count, last_month_avg,
      last_quarter_count, last_quarter_avg,
      last_year_count, last_year_avg,
      all_time_count, all_time_avg,
      publishers
    FROM price_target_consensus FINAL
    WHERE ticker = '${esc}'
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapPTConsensus(row) : null;
}
/**
 * Get price target consensus history for a ticker.
 */
export async function getPriceTargetConsensusHistory(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT
      ticker, toString(snapshot_date) AS snapshot_date,
      target_high, target_low, target_consensus, target_median,
      last_month_count, last_month_avg,
      last_quarter_count, last_quarter_avg,
      last_year_count, last_year_avg,
      all_time_count, all_time_avg,
      publishers
    FROM price_target_consensus FINAL
    ${whereClause(`ticker = '${esc}'`, dateFilter('snapshot_date', params?.start, params?.end))}
    ORDER BY snapshot_date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapPTConsensus);
}
// ── Price Target Changes ───────────────────────────────────────────
function mapPTChange(r) {
    return {
        ticker: r.ticker,
        publishedDate: r.published_date,
        newsPublisher: r.news_publisher,
        newsUrl: r.news_url,
        newsTitle: r.news_title,
        analystCompany: r.analyst_company,
        analystName: r.analyst_name,
        priceTargetOld: r.price_target_old,
        priceTargetNew: r.price_target_new,
        priceWhenPosted: r.price_when_posted,
    };
}
/**
 * Get price target changes for a ticker.
 */
export async function getPriceTargetChanges(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const limit = params?.limit ?? 50;
    const sql = `
    SELECT
      ticker, toString(published_date) AS published_date,
      news_publisher, news_url, news_title,
      analyst_company, analyst_name,
      price_target_old, price_target_new, price_when_posted
    FROM price_target_changes FINAL
    ${whereClause(`ticker = '${esc}'`, dateFilter('published_date', params?.start, params?.end))}
    ORDER BY published_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapPTChange);
}
// ── Analyst Grades ─────────────────────────────────────────────────
function mapGrade(r) {
    const action = ACTION_MAP[r.action] ?? 'maintain';
    return {
        ticker: r.ticker,
        date: r.date,
        gradingCompany: r.grading_company,
        previousGrade: r.previous_grade,
        newGrade: r.new_grade,
        action,
    };
}
/**
 * Get analyst grades (rating actions) for a ticker.
 */
export async function getAnalystGrades(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const limit = params?.limit ?? 100;
    const sql = `
    SELECT
      ticker, toString(date) AS date,
      grading_company, previous_grade, new_grade,
      toString(action) AS action
    FROM analyst_grades FINAL
    ${whereClause(`ticker = '${esc}'`, dateFilter('date', params?.start, params?.end))}
    ORDER BY date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapGrade);
}
// ── Analyst Grades Consensus ───────────────────────────────────────
function mapGradesConsensus(r) {
    return {
        ticker: r.ticker,
        snapshotDate: r.snapshot_date,
        strongBuy: r.strong_buy,
        buy: r.buy,
        hold: r.hold,
        sell: r.sell,
        strongSell: r.strong_sell,
        consensus: r.consensus,
    };
}
/**
 * Get analyst grades consensus distribution for a ticker.
 */
export async function getAnalystGradesConsensus(client, ticker) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT
      ticker, toString(snapshot_date) AS snapshot_date,
      strong_buy, buy, hold, sell, strong_sell, consensus
    FROM analyst_grades_consensus FINAL
    WHERE ticker = '${esc}'
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapGradesConsensus(row) : null;
}
/**
 * Get analyst grades consensus for multiple tickers.
 */
export async function getAnalystGradesConsensusMulti(client, tickers) {
    if (tickers.length === 0)
        return [];
    const inList = tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    WITH latest AS (
      SELECT ticker, max(snapshot_date) AS max_date
      FROM analyst_grades_consensus FINAL
      WHERE ticker IN (${inList})
      GROUP BY ticker
    )
    SELECT
      c.ticker, toString(c.snapshot_date) AS snapshot_date,
      c.strong_buy, c.buy, c.hold, c.sell, c.strong_sell, c.consensus
    FROM analyst_grades_consensus c FINAL
    INNER JOIN latest l ON c.ticker = l.ticker AND c.snapshot_date = l.max_date
    ORDER BY c.ticker
  `;
    const result = await client.query(sql);
    return result.rows.map(mapGradesConsensus);
}
//# sourceMappingURL=analyst.js.map