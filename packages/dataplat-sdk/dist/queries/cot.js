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
// ── COT Reports ────────────────────────────────────────────────────
function mapCOT(r) {
    return {
        cftcContractMarketCode: r.cftc_contract_market_code,
        reportDate: r.report_date,
        symbol: r.symbol,
        name: r.name,
        sector: r.sector,
        marketAndExchangeNames: r.market_and_exchange_names,
        cftcMarketCode: r.cftc_market_code,
        noncommercialLong: r.noncommercial_long,
        noncommercialShort: r.noncommercial_short,
        noncommercialSpreads: r.noncommercial_spreads,
        commercialLong: r.commercial_long,
        commercialShort: r.commercial_short,
        totalReportableLong: r.total_reportable_long,
        totalReportableShort: r.total_reportable_short,
        nonreportableLong: r.nonreportable_long,
        nonreportableShort: r.nonreportable_short,
        openInterestAll: r.open_interest_all,
        changeNoncommercialLong: r.change_noncommercial_long,
        changeNoncommercialShort: r.change_noncommercial_short,
        changeCommercialLong: r.change_commercial_long,
        changeCommercialShort: r.change_commercial_short,
        pctOpenInterestNoncommLong: r.pct_open_interest_noncomm_long,
        pctOpenInterestNoncommShort: r.pct_open_interest_noncomm_short,
        pctOpenInterestCommLong: r.pct_open_interest_comm_long,
        pctOpenInterestCommShort: r.pct_open_interest_comm_short,
        tradersTotal: r.traders_total,
        tradersNoncommLong: r.traders_noncomm_long,
        tradersNoncommShort: r.traders_noncomm_short,
        tradersCommLong: r.traders_comm_long,
        tradersCommShort: r.traders_comm_short,
    };
}
/**
 * Get COT reports for a symbol.
 */
export async function getCOTReports(client, symbol, params) {
    const esc = symbol.replace(/'/g, "\\'");
    const limit = params?.limit ?? 52; // 1 year of weekly reports
    const sql = `
    SELECT
      cftc_contract_market_code, toString(report_date) AS report_date,
      symbol, name, sector, market_and_exchange_names, cftc_market_code,
      noncommercial_long, noncommercial_short, noncommercial_spreads,
      commercial_long, commercial_short,
      total_reportable_long, total_reportable_short,
      nonreportable_long, nonreportable_short,
      open_interest_all,
      change_noncommercial_long, change_noncommercial_short,
      change_commercial_long, change_commercial_short,
      pct_open_interest_noncomm_long, pct_open_interest_noncomm_short,
      pct_open_interest_comm_long, pct_open_interest_comm_short,
      traders_total, traders_noncomm_long, traders_noncomm_short,
      traders_comm_long, traders_comm_short
    FROM cot_reports FINAL
    ${whereClause(`symbol = '${esc}'`, dateFilter('report_date', params?.start, params?.end))}
    ORDER BY report_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapCOT);
}
/**
 * Get latest COT report for a symbol.
 */
export async function getCOTReportLatest(client, symbol) {
    const esc = symbol.replace(/'/g, "\\'");
    const sql = `
    SELECT
      cftc_contract_market_code, toString(report_date) AS report_date,
      symbol, name, sector, market_and_exchange_names, cftc_market_code,
      noncommercial_long, noncommercial_short, noncommercial_spreads,
      commercial_long, commercial_short,
      total_reportable_long, total_reportable_short,
      nonreportable_long, nonreportable_short,
      open_interest_all,
      change_noncommercial_long, change_noncommercial_short,
      change_commercial_long, change_commercial_short,
      pct_open_interest_noncomm_long, pct_open_interest_noncomm_short,
      pct_open_interest_comm_long, pct_open_interest_comm_short,
      traders_total, traders_noncomm_long, traders_noncomm_short,
      traders_comm_long, traders_comm_short
    FROM cot_reports FINAL
    WHERE symbol = '${esc}'
    ORDER BY report_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapCOT(row) : null;
}
/**
 * Get list of available COT symbols.
 */
export async function getCOTSymbols(client) {
    const sql = `
    SELECT DISTINCT symbol, name, sector
    FROM cot_reports FINAL
    ORDER BY sector, symbol
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Get COT reports by sector.
 */
export async function getCOTReportsBySector(client, sector, params) {
    const esc = sector.replace(/'/g, "\\'");
    const sql = `
    WITH latest AS (
      SELECT symbol, max(report_date) AS max_date
      FROM cot_reports FINAL
      WHERE sector = '${esc}'
        ${dateFilter('report_date', params?.start, params?.end) ? 'AND ' + dateFilter('report_date', params?.start, params?.end) : ''}
      GROUP BY symbol
    )
    SELECT
      c.cftc_contract_market_code, toString(c.report_date) AS report_date,
      c.symbol, c.name, c.sector, c.market_and_exchange_names, c.cftc_market_code,
      c.noncommercial_long, c.noncommercial_short, c.noncommercial_spreads,
      c.commercial_long, c.commercial_short,
      c.total_reportable_long, c.total_reportable_short,
      c.nonreportable_long, c.nonreportable_short,
      c.open_interest_all,
      c.change_noncommercial_long, c.change_noncommercial_short,
      c.change_commercial_long, c.change_commercial_short,
      c.pct_open_interest_noncomm_long, c.pct_open_interest_noncomm_short,
      c.pct_open_interest_comm_long, c.pct_open_interest_comm_short,
      c.traders_total, c.traders_noncomm_long, c.traders_noncomm_short,
      c.traders_comm_long, c.traders_comm_short
    FROM cot_reports c FINAL
    INNER JOIN latest l ON c.symbol = l.symbol AND c.report_date = l.max_date
    ORDER BY c.symbol
  `;
    const result = await client.query(sql);
    return result.rows.map(mapCOT);
}
// ── Net Positioning ────────────────────────────────────────────────
function mapNetPositioning(r) {
    return {
        symbol: r.symbol,
        name: r.name,
        reportDate: r.report_date,
        noncommercialNet: r.noncommercial_net,
        commercialNet: r.commercial_net,
        nonreportableNet: r.nonreportable_net,
        netChange: r.net_change,
    };
}
/**
 * Get net positioning for all symbols (latest report).
 */
export async function getCOTNetPositioning(client) {
    const sql = `
    WITH latest AS (
      SELECT symbol, max(report_date) AS max_date
      FROM cot_reports FINAL
      GROUP BY symbol
    ),
    current AS (
      SELECT
        c.symbol, c.name, c.report_date,
        coalesce(c.noncommercial_long, 0) - coalesce(c.noncommercial_short, 0) AS noncommercial_net,
        coalesce(c.commercial_long, 0) - coalesce(c.commercial_short, 0) AS commercial_net,
        coalesce(c.nonreportable_long, 0) - coalesce(c.nonreportable_short, 0) AS nonreportable_net
      FROM cot_reports c FINAL
      INNER JOIN latest l ON c.symbol = l.symbol AND c.report_date = l.max_date
    ),
    prev AS (
      SELECT
        c.symbol,
        coalesce(c.noncommercial_long, 0) - coalesce(c.noncommercial_short, 0) AS prev_noncomm_net
      FROM cot_reports c FINAL
      INNER JOIN (
        SELECT symbol, max(report_date) AS max_date
        FROM cot_reports FINAL
        WHERE report_date < (SELECT max(report_date) FROM cot_reports)
        GROUP BY symbol
      ) p ON c.symbol = p.symbol AND c.report_date = p.max_date
    )
    SELECT
      c.symbol, c.name, toString(c.report_date) AS report_date,
      c.noncommercial_net, c.commercial_net, c.nonreportable_net,
      c.noncommercial_net - p.prev_noncomm_net AS net_change
    FROM current c
    LEFT JOIN prev p ON c.symbol = p.symbol
    ORDER BY c.symbol
  `;
    const result = await client.query(sql);
    return result.rows.map(mapNetPositioning);
}
// ── Net Positioning History ────────────────────────────────────────
function mapNetHistory(r) {
    return {
        reportDate: r.report_date,
        noncommercialNet: r.noncommercial_net,
        commercialNet: r.commercial_net,
        openInterestAll: r.open_interest_all,
        netPctOi: r.net_pct_oi,
    };
}
/**
 * Get historical net positioning for a symbol.
 */
export async function getCOTNetHistory(client, symbol, params) {
    const esc = symbol.replace(/'/g, "\\'");
    const limit = params?.limit ?? 104; // 2 years of weekly reports
    const sql = `
    SELECT
      toString(report_date) AS report_date,
      coalesce(noncommercial_long, 0) - coalesce(noncommercial_short, 0) AS noncommercial_net,
      coalesce(commercial_long, 0) - coalesce(commercial_short, 0) AS commercial_net,
      open_interest_all,
      CASE WHEN open_interest_all > 0
        THEN round((coalesce(noncommercial_long, 0) - coalesce(noncommercial_short, 0)) / open_interest_all * 100, 2)
        ELSE NULL END AS net_pct_oi
    FROM cot_reports FINAL
    ${whereClause(`symbol = '${esc}'`, dateFilter('report_date', params?.start, params?.end))}
    ORDER BY report_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapNetHistory);
}
/**
 * Get symbols with extreme speculator positioning (top/bottom percentiles).
 */
export async function getCOTExtremes(client, threshold = 90, weeks = 52) {
    const sql = `
    WITH history AS (
      SELECT
        symbol, name, report_date,
        coalesce(noncommercial_long, 0) - coalesce(noncommercial_short, 0) AS noncommercial_net
      FROM cot_reports FINAL
      WHERE report_date >= today() - INTERVAL ${weeks} WEEK
    ),
    percentiles AS (
      SELECT
        symbol, name, report_date, noncommercial_net,
        percent_rank() OVER (PARTITION BY symbol ORDER BY noncommercial_net) * 100 AS pctile
      FROM history
    ),
    latest AS (
      SELECT symbol, max(report_date) AS max_date
      FROM percentiles
      GROUP BY symbol
    )
    SELECT
      p.symbol, p.name, toString(p.report_date) AS report_date,
      p.noncommercial_net, round(p.pctile, 1) AS pctile,
      CASE WHEN p.pctile >= ${threshold} THEN 'long'
           WHEN p.pctile <= ${100 - threshold} THEN 'short'
           ELSE 'neutral' END AS direction
    FROM percentiles p
    INNER JOIN latest l ON p.symbol = l.symbol AND p.report_date = l.max_date
    WHERE p.pctile >= ${threshold} OR p.pctile <= ${100 - threshold}
    ORDER BY abs(p.pctile - 50) DESC
  `;
    const result = await client.query(sql);
    return result.rows
        .filter((r) => r.direction !== 'neutral')
        .map((r) => ({
        symbol: r.symbol,
        name: r.name,
        reportDate: r.report_date,
        noncommercialNet: r.noncommercial_net,
        pctile: r.pctile,
        direction: r.direction,
    }));
}
//# sourceMappingURL=cot.js.map