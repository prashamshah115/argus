// ── Helpers ────────────────────────────────────────────────────────
function dateFilter(col, start, end) {
    const parts = [];
    if (start)
        parts.push(`${col} >= '${start}'`);
    if (end)
        parts.push(`${col} <= '${end}'`);
    return parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '';
}
// ── Weekly Petroleum ───────────────────────────────────────────────
function mapWeekly(r) {
    return {
        date: r.date,
        crudeProduction: r.crude_production,
        crudeImports: r.crude_imports,
        crudeExports: r.crude_exports,
        crudeStocks: r.crude_stocks,
        sprStocks: r.spr_stocks,
        gasolineStocks: r.gasoline_stocks,
        distillateStocks: r.distillate_stocks,
        productSupplied: r.product_supplied,
        gasolineSupplied: r.gasoline_supplied,
        distillateSupplied: r.distillate_supplied,
        jetFuelSupplied: r.jet_fuel_supplied,
        refineryUtilization: r.refinery_utilization,
        refineryInputs: r.refinery_inputs,
    };
}
/**
 * Get EIA Weekly Petroleum Status Report data.
 */
export async function getEIAPetroleumWeekly(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      crude_production, crude_imports, crude_exports,
      crude_stocks, spr_stocks, gasoline_stocks, distillate_stocks,
      product_supplied, gasoline_supplied, distillate_supplied, jet_fuel_supplied,
      refinery_utilization, refinery_inputs
    FROM eia_petroleum_weekly FINAL
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapWeekly);
}
/**
 * Get latest weekly petroleum report.
 */
export async function getEIAPetroleumWeeklyLatest(client) {
    const sql = `
    SELECT
      toString(date) AS date,
      crude_production, crude_imports, crude_exports,
      crude_stocks, spr_stocks, gasoline_stocks, distillate_stocks,
      product_supplied, gasoline_supplied, distillate_supplied, jet_fuel_supplied,
      refinery_utilization, refinery_inputs
    FROM eia_petroleum_weekly FINAL
    ORDER BY date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapWeekly(row) : null;
}
// ── Monthly Petroleum ──────────────────────────────────────────────
function mapMonthly(r) {
    return {
        date: r.date,
        opecProduction: r.opec_production,
        usProduction: r.us_production,
        russiaProduction: r.russia_production,
        saudiProduction: r.saudi_production,
        iranProduction: r.iran_production,
        iraqProduction: r.iraq_production,
        uaeProduction: r.uae_production,
        worldProduction: r.world_production,
        importsPersianGulf: r.imports_persian_gulf,
        importsCanada: r.imports_canada,
        importsMexico: r.imports_mexico,
        importsTotal: r.imports_total,
    };
}
/**
 * Get EIA Monthly Global Production + US Imports data.
 */
export async function getEIAPetroleumMonthly(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      opec_production, us_production, russia_production,
      saudi_production, iran_production, iraq_production, uae_production,
      world_production,
      imports_persian_gulf, imports_canada, imports_mexico, imports_total
    FROM eia_petroleum_monthly FINAL
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapMonthly);
}
// ── OPEC Share (computed view) ─────────────────────────────────────
function mapOPEC(r) {
    return {
        date: r.date,
        opecProduction: r.opec_production,
        saudiProduction: r.saudi_production,
        iranProduction: r.iran_production,
        iraqProduction: r.iraq_production,
        uaeProduction: r.uae_production,
        russiaProduction: r.russia_production,
        usProduction: r.us_production,
        worldProduction: r.world_production,
        saudiPct: r.saudi_pct,
        iranPct: r.iran_pct,
        iraqPct: r.iraq_pct,
        uaePct: r.uae_pct,
        opecMom: r.opec_mom,
        iranMom: r.iran_mom,
        usMom: r.us_mom,
    };
}
/**
 * Get OPEC production shares with MoM deltas.
 * Computed from eia_petroleum_monthly.
 */
export async function getOPECShare(client, params) {
    const sql = `
    WITH data AS (
      SELECT
        date,
        opec_production,
        saudi_production,
        iran_production,
        iraq_production,
        uae_production,
        russia_production,
        us_production,
        world_production,
        lagInFrame(opec_production) OVER (ORDER BY date) AS prev_opec,
        lagInFrame(iran_production) OVER (ORDER BY date) AS prev_iran,
        lagInFrame(us_production) OVER (ORDER BY date) AS prev_us
      FROM eia_petroleum_monthly FINAL
    )
    SELECT
      toString(date) AS date,
      opec_production,
      saudi_production,
      iran_production,
      iraq_production,
      uae_production,
      russia_production,
      us_production,
      world_production,
      CASE WHEN world_production > 0 THEN round(saudi_production / world_production * 100, 2) ELSE NULL END AS saudi_pct,
      CASE WHEN world_production > 0 THEN round(iran_production / world_production * 100, 2) ELSE NULL END AS iran_pct,
      CASE WHEN world_production > 0 THEN round(iraq_production / world_production * 100, 2) ELSE NULL END AS iraq_pct,
      CASE WHEN world_production > 0 THEN round(uae_production / world_production * 100, 2) ELSE NULL END AS uae_pct,
      CASE WHEN prev_opec > 0 THEN round((opec_production - prev_opec) / prev_opec * 100, 2) ELSE NULL END AS opec_mom,
      CASE WHEN prev_iran > 0 THEN round((iran_production - prev_iran) / prev_iran * 100, 2) ELSE NULL END AS iran_mom,
      CASE WHEN prev_us > 0 THEN round((us_production - prev_us) / prev_us * 100, 2) ELSE NULL END AS us_mom
    FROM data
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapOPEC);
}
// ── Persian Gulf Dependency ────────────────────────────────────────
function mapGulf(r) {
    return {
        date: r.date,
        importsPersianGulf: r.imports_persian_gulf,
        importsTotal: r.imports_total,
        gulfPct: r.gulf_pct,
        gulfMom: r.gulf_mom,
        totalMom: r.total_mom,
    };
}
/**
 * Get Persian Gulf import dependency.
 * Computed from eia_petroleum_monthly.
 */
export async function getPersianGulfDependency(client, params) {
    const sql = `
    WITH data AS (
      SELECT
        date,
        imports_persian_gulf,
        imports_total,
        lagInFrame(imports_persian_gulf) OVER (ORDER BY date) AS prev_gulf,
        lagInFrame(imports_total) OVER (ORDER BY date) AS prev_total
      FROM eia_petroleum_monthly FINAL
    )
    SELECT
      toString(date) AS date,
      imports_persian_gulf,
      imports_total,
      CASE WHEN imports_total > 0 THEN round(imports_persian_gulf / imports_total * 100, 2) ELSE NULL END AS gulf_pct,
      CASE WHEN prev_gulf > 0 THEN round((imports_persian_gulf - prev_gulf) / prev_gulf * 100, 2) ELSE NULL END AS gulf_mom,
      CASE WHEN prev_total > 0 THEN round((imports_total - prev_total) / prev_total * 100, 2) ELSE NULL END AS total_mom
    FROM data
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapGulf);
}
// ── Stocks vs 5-Year Average ───────────────────────────────────────
function mapStocksVs5Yr(r) {
    return {
        date: r.date,
        currentStocks: r.current_stocks,
        fiveYrAvg: r.five_yr_avg,
        fiveYrMin: r.five_yr_min,
        fiveYrMax: r.five_yr_max,
        vsAvg: r.vs_avg,
        vsAvgPct: r.vs_avg_pct,
    };
}
/**
 * Get crude stocks vs 5-year average/min/max.
 * Computed from eia_petroleum_weekly.
 */
export async function getPetroleumStocksVs5Yr(client) {
    const sql = `
    WITH weekly AS (
      SELECT
        date,
        dayOfYear(date) AS day_of_year,
        crude_stocks
      FROM eia_petroleum_weekly FINAL
      WHERE crude_stocks IS NOT NULL
    ),
    historical AS (
      SELECT
        day_of_year,
        avg(crude_stocks) AS five_yr_avg,
        min(crude_stocks) AS five_yr_min,
        max(crude_stocks) AS five_yr_max
      FROM weekly
      WHERE date >= today() - INTERVAL 5 YEAR AND date < today() - INTERVAL 1 YEAR
      GROUP BY day_of_year
    ),
    current_year AS (
      SELECT
        date,
        dayOfYear(date) AS day_of_year,
        crude_stocks AS current_stocks
      FROM weekly
      WHERE date >= toStartOfYear(today())
    )
    SELECT
      toString(c.date) AS date,
      c.current_stocks,
      round(h.five_yr_avg, 2) AS five_yr_avg,
      round(h.five_yr_min, 2) AS five_yr_min,
      round(h.five_yr_max, 2) AS five_yr_max,
      round(c.current_stocks - h.five_yr_avg, 2) AS vs_avg,
      round((c.current_stocks - h.five_yr_avg) / h.five_yr_avg * 100, 2) AS vs_avg_pct
    FROM current_year c
    INNER JOIN historical h ON c.day_of_year = h.day_of_year
    ORDER BY c.date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapStocksVs5Yr);
}
function mapSupplyDemand(r) {
    return {
        date: r.date,
        crudeProduction: r.crude_production,
        crudeImports: r.crude_imports,
        crudeExports: r.crude_exports,
        crudeNetImports: r.crude_net_imports,
        crudeStocks: r.crude_stocks,
        sprStocks: r.spr_stocks,
        totalStocks: r.total_stocks,
        productSupplied: r.product_supplied,
        refineryUtilization: r.refinery_utilization,
        daysOfSupply: r.days_of_supply,
        crudeStocksWow: r.crude_stocks_wow,
        sprStocksWow: r.spr_stocks_wow,
    };
}
/**
 * Get petroleum supply/demand balance with WoW changes.
 */
export async function getPetroleumSupplyDemand(client, params) {
    const sql = `
    WITH data AS (
      SELECT
        date,
        crude_production,
        crude_imports,
        crude_exports,
        crude_imports - crude_exports AS crude_net_imports,
        crude_stocks,
        spr_stocks,
        crude_stocks + spr_stocks AS total_stocks,
        product_supplied,
        refinery_utilization,
        refinery_inputs,
        CASE WHEN product_supplied > 0
          THEN round((crude_stocks + spr_stocks) / product_supplied * 7, 1)
          ELSE NULL END AS days_of_supply,
        lagInFrame(crude_stocks) OVER (ORDER BY date) AS prev_crude_stocks,
        lagInFrame(spr_stocks) OVER (ORDER BY date) AS prev_spr_stocks
      FROM eia_petroleum_weekly FINAL
    )
    SELECT
      toString(date) AS date,
      crude_production,
      crude_imports,
      crude_exports,
      crude_net_imports,
      crude_stocks,
      spr_stocks,
      total_stocks,
      product_supplied,
      refinery_utilization,
      days_of_supply,
      round(crude_stocks - prev_crude_stocks, 2) AS crude_stocks_wow,
      round(spr_stocks - prev_spr_stocks, 2) AS spr_stocks_wow
    FROM data
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapSupplyDemand);
}
// ── Backward Compat Aliases ────────────────────────────────────────
/**
 * @deprecated Use getEIAPetroleumWeekly — alias for backward compat
 */
export const getPetroleumWeekly = getEIAPetroleumWeekly;
//# sourceMappingURL=eia.js.map