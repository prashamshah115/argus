function dateFilter(col, start, end) {
    const parts = [];
    if (start)
        parts.push(`${col} >= '${start}'`);
    if (end)
        parts.push(`${col} <= '${end}'`);
    return parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : '';
}
function mapYield(r) {
    return {
        date: r.date,
        yield1Month: r.yield_1_month,
        yield3Month: r.yield_3_month,
        yield1Year: r.yield_1_year,
        yield2Year: r.yield_2_year,
        yield5Year: r.yield_5_year,
        yield10Year: r.yield_10_year,
        yield30Year: r.yield_30_year,
    };
}
export async function getTreasuryYields(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      yield_1_month, yield_3_month, yield_1_year,
      yield_2_year, yield_5_year, yield_10_year, yield_30_year
    FROM v_interest_rates_merged
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapYield);
}
export async function getYieldCurve(client, date) {
    const sql = `
    SELECT
      yield_1_month, yield_3_month, yield_1_year,
      yield_2_year, yield_5_year, yield_10_year, yield_30_year
    FROM v_interest_rates_merged
    WHERE date <= '${date}'
    ORDER BY date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    if (!row)
        return [];
    return [
        { maturity: '1M', yield: row.yield_1_month },
        { maturity: '3M', yield: row.yield_3_month },
        { maturity: '1Y', yield: row.yield_1_year },
        { maturity: '2Y', yield: row.yield_2_year },
        { maturity: '5Y', yield: row.yield_5_year },
        { maturity: '10Y', yield: row.yield_10_year },
        { maturity: '30Y', yield: row.yield_30_year },
    ];
}
export async function getYieldCurveTimeSeries(client, dates) {
    const results = [];
    for (const date of dates) {
        const curve = await getYieldCurve(client, date);
        results.push({ date, curve });
    }
    return results;
}
function mapInflation(r) {
    return {
        date: r.date,
        cpi: r.cpi,
        cpiCore: r.cpi_core,
        pce: r.pce,
        pceCore: r.pce_core,
        pceSpending: r.pce_spending,
    };
}
export async function getInflation(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      cpi, cpi_core, pce, pce_core, pce_spending
    FROM v_inflation_merged
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapInflation);
}
function mapLabor(r) {
    return {
        date: r.date,
        unemploymentRate: r.unemployment_rate,
        laborForceParticipationRate: r.labor_force_participation_rate,
        avgHourlyEarnings: r.avg_hourly_earnings,
        jobOpenings: r.job_openings,
    };
}
export async function getLaborMarket(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      unemployment_rate, labor_force_participation_rate,
      avg_hourly_earnings, job_openings
    FROM v_labor_market_merged
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapLabor);
}
function mapInflExp(r) {
    return {
        date: r.date,
        market5Year: r.market_5_year,
        market10Year: r.market_10_year,
        forwardYears5To10: r.forward_years_5_to_10,
        model1Year: r.model_1_year,
        model5Year: r.model_5_year,
        model10Year: r.model_10_year,
        model30Year: r.model_30_year,
    };
}
export async function getInflationExpectations(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      market_5_year, market_10_year, forward_years_5_to_10,
      model_1_year, model_5_year, model_10_year, model_30_year
    FROM inflation_expectations
    ${dateFilter('date', params?.start, params?.end)}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapInflExp);
}
//# sourceMappingURL=macro.js.map