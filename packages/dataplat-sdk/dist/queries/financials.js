function escTicker(t) {
    return t.replace(/'/g, "\\'");
}
function tickerList(tickers) {
    return tickers.map((t) => `'${escTicker(t)}'`).join(', ');
}
/**
 * Map the timeframe param ('annual'|'quarterly') to a SQL filter
 * using the new schema's fiscal_period column.
 *   annual     → fiscal_period = 'FY'
 *   quarterly  → fiscal_period IN ('Q1','Q2','Q3','Q4')
 */
function timeframeFilter(tf) {
    if (tf === 'annual')
        return "fiscal_period = 'FY'";
    if (tf === 'quarterly')
        return "fiscal_period IN ('Q1','Q2','Q3','Q4')";
    return '';
}
/** Derive a virtual timeframe value from fiscal_period for backward compat. */
function deriveTimeframe(fiscalPeriod) {
    return fiscalPeriod === 'FY' ? 'annual' : 'quarterly';
}
function mapRow(r) {
    return {
        ticker: r.ticker,
        cik: r.cik,
        periodStart: r.period_start,
        periodEnd: r.period_end,
        fiscalYear: r.fiscal_year,
        fiscalPeriod: r.fiscal_period,
        formType: r.form_type,
        filedDate: r.filed_date,
        accessionNumber: r.accession_number,
        revenue: r.revenue,
        costOfRevenue: r.cost_of_revenue,
        grossProfit: r.gross_profit,
        operatingExpenses: r.operating_expenses,
        operatingIncome: r.operating_income,
        netIncome: r.net_income,
        basicEps: r.basic_eps,
        dilutedEps: r.diluted_eps,
        researchAndDev: r.research_and_dev,
        sgaExpenses: r.sga_expenses,
        incomeTax: r.income_tax,
        interestExpense: r.interest_expense,
        ebitda: r.ebitda,
        totalAssets: r.total_assets,
        currentAssets: r.current_assets,
        noncurrentAssets: r.noncurrent_assets,
        totalLiabilities: r.total_liabilities,
        currentLiabilities: r.current_liabilities,
        noncurrentLiabilities: r.noncurrent_liabilities,
        totalEquity: r.total_equity,
        retainedEarnings: r.retained_earnings,
        longTermDebt: r.long_term_debt,
        shortTermDebt: r.short_term_debt,
        cashAndEquivalents: r.cash_and_equivalents,
        inventory: r.inventory,
        accountsReceivable: r.accounts_receivable,
        accountsPayable: r.accounts_payable,
        goodwill: r.goodwill,
        operatingCashFlow: r.operating_cash_flow,
        investingCashFlow: r.investing_cash_flow,
        financingCashFlow: r.financing_cash_flow,
        capex: r.capex,
        dividendsPaid: r.dividends_paid,
        depreciationAmortization: r.depreciation_amortization,
        sharesOutstanding: r.shares_outstanding,
        weightedAvgSharesBasic: r.weighted_avg_shares_basic,
        weightedAvgSharesDiluted: r.weighted_avg_shares_diluted,
        stockBasedCompensation: r.stock_based_compensation,
        buybackValue: r.buyback_value,
        dividendsPerShare: r.dividends_per_share,
        // Derived for backward compat
        timeframe: deriveTimeframe(r.fiscal_period),
    };
}
export async function getFinancials(client, params) {
    const filters = [`ticker = '${escTicker(params.ticker)}'`];
    const tfFilter = timeframeFilter(params.timeframe);
    if (tfFilter)
        filters.push(tfFilter);
    if (params.fiscalYear) {
        filters.push(`fiscal_year = '${params.fiscalYear}'`);
    }
    if (params.fiscalPeriod) {
        filters.push(`fiscal_period = '${params.fiscalPeriod}'`);
    }
    const limit = params.limit ?? 40;
    const sql = `
    SELECT *
    FROM v_financials_merged
    WHERE ${filters.join(' AND ')}
    ORDER BY period_end DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
export async function getIncomeStatement(client, ticker, timeframe = 'quarterly', limit = 12) {
    return getFinancials(client, { ticker, timeframe, limit });
}
export async function getBalanceSheet(client, ticker, timeframe = 'quarterly', limit = 12) {
    return getFinancials(client, { ticker, timeframe, limit });
}
export async function getCashFlow(client, ticker, timeframe = 'quarterly', limit = 12) {
    return getFinancials(client, { ticker, timeframe, limit });
}
/** Get a single metric across multiple tickers for comparison. */
export async function getMetric(client, params) {
    if (params.tickers.length === 0)
        return [];
    // Map camelCase metric name to snake_case column
    const colMap = {
        revenue: 'revenue',
        costOfRevenue: 'cost_of_revenue',
        grossProfit: 'gross_profit',
        operatingExpenses: 'operating_expenses',
        operatingIncome: 'operating_income',
        netIncome: 'net_income',
        basicEps: 'basic_eps',
        dilutedEps: 'diluted_eps',
        totalAssets: 'total_assets',
        totalLiabilities: 'total_liabilities',
        totalEquity: 'total_equity',
        longTermDebt: 'long_term_debt',
        operatingCashFlow: 'operating_cash_flow',
        investingCashFlow: 'investing_cash_flow',
        financingCashFlow: 'financing_cash_flow',
        researchAndDev: 'research_and_dev',
        sgaExpenses: 'sga_expenses',
        ebitda: 'ebitda',
        interestExpense: 'interest_expense',
        capex: 'capex',
        sharesOutstanding: 'shares_outstanding',
        weightedAvgSharesBasic: 'weighted_avg_shares_basic',
        weightedAvgSharesDiluted: 'weighted_avg_shares_diluted',
        stockBasedCompensation: 'stock_based_compensation',
        cashAndEquivalents: 'cash_and_equivalents',
        retainedEarnings: 'retained_earnings',
        shortTermDebt: 'short_term_debt',
    };
    const col = colMap[params.metric] ?? params.metric;
    const limit = params.limit ?? 20;
    const tfFilter = timeframeFilter(params.timeframe);
    const tfClause = tfFilter ? `AND ${tfFilter}` : '';
    const sql = `
    SELECT
      ticker,
      toString(period_end) AS periodEnd,
      fiscal_year AS fiscalYear,
      fiscal_period AS fiscalPeriod,
      ${col} AS value
    FROM v_financials_merged
    WHERE ticker IN (${tickerList(params.tickers)})
      ${tfClause}
    ORDER BY ticker, period_end DESC
    LIMIT ${limit * params.tickers.length}
  `;
    const result = await client.query(sql);
    return result.rows;
}
//# sourceMappingURL=financials.js.map