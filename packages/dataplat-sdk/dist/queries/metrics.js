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
// ── Transform functions (snake_case -> camelCase) ──
function transformFinancialRatios(r) {
    return {
        symbol: r.symbol,
        date: r.date,
        fiscalYear: r.fiscal_year,
        period: r.period,
        reportedCurrency: r.reported_currency,
        grossProfitMargin: r.gross_profit_margin,
        ebitMargin: r.ebit_margin,
        ebitdaMargin: r.ebitda_margin,
        operatingProfitMargin: r.operating_profit_margin,
        pretaxProfitMargin: r.pretax_profit_margin,
        continuousOperationsProfitMargin: r.continuous_operations_profit_margin,
        netProfitMargin: r.net_profit_margin,
        bottomLineProfitMargin: r.bottom_line_profit_margin,
        receivablesTurnover: r.receivables_turnover,
        payablesTurnover: r.payables_turnover,
        inventoryTurnover: r.inventory_turnover,
        fixedAssetTurnover: r.fixed_asset_turnover,
        assetTurnover: r.asset_turnover,
        currentRatio: r.current_ratio,
        quickRatio: r.quick_ratio,
        solvencyRatio: r.solvency_ratio,
        cashRatio: r.cash_ratio,
        priceToEarningsRatio: r.price_to_earnings_ratio,
        priceToEarningsGrowthRatio: r.price_to_earnings_growth_ratio,
        forwardPriceToEarningsGrowthRatio: r.forward_price_to_earnings_growth_ratio,
        priceToBookRatio: r.price_to_book_ratio,
        priceToSalesRatio: r.price_to_sales_ratio,
        priceToFreeCashFlowRatio: r.price_to_free_cash_flow_ratio,
        priceToOperatingCashFlowRatio: r.price_to_operating_cash_flow_ratio,
        debtToAssetsRatio: r.debt_to_assets_ratio,
        debtToEquityRatio: r.debt_to_equity_ratio,
        debtToCapitalRatio: r.debt_to_capital_ratio,
        longTermDebtToCapitalRatio: r.long_term_debt_to_capital_ratio,
        financialLeverageRatio: r.financial_leverage_ratio,
        workingCapitalTurnoverRatio: r.working_capital_turnover_ratio,
        operatingCashFlowRatio: r.operating_cash_flow_ratio,
        operatingCashFlowSalesRatio: r.operating_cash_flow_sales_ratio,
        freeCashFlowOperatingCashFlowRatio: r.free_cash_flow_operating_cash_flow_ratio,
        debtServiceCoverageRatio: r.debt_service_coverage_ratio,
        interestCoverageRatio: r.interest_coverage_ratio,
        shortTermOperatingCashFlowCoverageRatio: r.short_term_operating_cash_flow_coverage_ratio,
        operatingCashFlowCoverageRatio: r.operating_cash_flow_coverage_ratio,
        capitalExpenditureCoverageRatio: r.capital_expenditure_coverage_ratio,
        dividendPaidAndCapexCoverageRatio: r.dividend_paid_and_capex_coverage_ratio,
        dividendPayoutRatio: r.dividend_payout_ratio,
        dividendYield: r.dividend_yield,
        dividendYieldPercentage: r.dividend_yield_percentage,
        revenuePerShare: r.revenue_per_share,
        netIncomePerShare: r.net_income_per_share,
        interestDebtPerShare: r.interest_debt_per_share,
        cashPerShare: r.cash_per_share,
        bookValuePerShare: r.book_value_per_share,
        tangibleBookValuePerShare: r.tangible_book_value_per_share,
        shareholdersEquityPerShare: r.shareholders_equity_per_share,
        operatingCashFlowPerShare: r.operating_cash_flow_per_share,
        capexPerShare: r.capex_per_share,
        freeCashFlowPerShare: r.free_cash_flow_per_share,
        dividendPerShare: r.dividend_per_share,
        netIncomePerEbt: r.net_income_per_ebt,
        ebtPerEbit: r.ebt_per_ebit,
        priceToFairValue: r.price_to_fair_value,
        debtToMarketCap: r.debt_to_market_cap,
        effectiveTaxRate: r.effective_tax_rate,
        enterpriseValueMultiple: r.enterprise_value_multiple,
    };
}
function transformFinancialRatiosTTM(r) {
    return {
        symbol: r.symbol,
        snapshotDate: r.snapshot_date,
        grossProfitMargin: r.gross_profit_margin,
        ebitMargin: r.ebit_margin,
        ebitdaMargin: r.ebitda_margin,
        operatingProfitMargin: r.operating_profit_margin,
        pretaxProfitMargin: r.pretax_profit_margin,
        continuousOperationsProfitMargin: r.continuous_operations_profit_margin,
        netProfitMargin: r.net_profit_margin,
        bottomLineProfitMargin: r.bottom_line_profit_margin,
        receivablesTurnover: r.receivables_turnover,
        payablesTurnover: r.payables_turnover,
        inventoryTurnover: r.inventory_turnover,
        fixedAssetTurnover: r.fixed_asset_turnover,
        assetTurnover: r.asset_turnover,
        currentRatio: r.current_ratio,
        quickRatio: r.quick_ratio,
        solvencyRatio: r.solvency_ratio,
        cashRatio: r.cash_ratio,
        priceToEarningsRatio: r.price_to_earnings_ratio,
        priceToEarningsGrowthRatio: r.price_to_earnings_growth_ratio,
        forwardPriceToEarningsGrowthRatio: r.forward_price_to_earnings_growth_ratio,
        priceToBookRatio: r.price_to_book_ratio,
        priceToSalesRatio: r.price_to_sales_ratio,
        priceToFreeCashFlowRatio: r.price_to_free_cash_flow_ratio,
        priceToOperatingCashFlowRatio: r.price_to_operating_cash_flow_ratio,
        debtToAssetsRatio: r.debt_to_assets_ratio,
        debtToEquityRatio: r.debt_to_equity_ratio,
        debtToCapitalRatio: r.debt_to_capital_ratio,
        longTermDebtToCapitalRatio: r.long_term_debt_to_capital_ratio,
        financialLeverageRatio: r.financial_leverage_ratio,
        workingCapitalTurnoverRatio: r.working_capital_turnover_ratio,
        operatingCashFlowRatio: r.operating_cash_flow_ratio,
        operatingCashFlowSalesRatio: r.operating_cash_flow_sales_ratio,
        freeCashFlowOperatingCashFlowRatio: r.free_cash_flow_operating_cash_flow_ratio,
        debtServiceCoverageRatio: r.debt_service_coverage_ratio,
        interestCoverageRatio: r.interest_coverage_ratio,
        shortTermOperatingCashFlowCoverageRatio: r.short_term_operating_cash_flow_coverage_ratio,
        operatingCashFlowCoverageRatio: r.operating_cash_flow_coverage_ratio,
        capitalExpenditureCoverageRatio: r.capital_expenditure_coverage_ratio,
        dividendPaidAndCapexCoverageRatio: r.dividend_paid_and_capex_coverage_ratio,
        dividendPayoutRatio: r.dividend_payout_ratio,
        dividendYield: r.dividend_yield,
        enterpriseValue: r.enterprise_value,
        revenuePerShare: r.revenue_per_share,
        netIncomePerShare: r.net_income_per_share,
        interestDebtPerShare: r.interest_debt_per_share,
        cashPerShare: r.cash_per_share,
        bookValuePerShare: r.book_value_per_share,
        tangibleBookValuePerShare: r.tangible_book_value_per_share,
        shareholdersEquityPerShare: r.shareholders_equity_per_share,
        operatingCashFlowPerShare: r.operating_cash_flow_per_share,
        capexPerShare: r.capex_per_share,
        freeCashFlowPerShare: r.free_cash_flow_per_share,
        dividendPerShare: r.dividend_per_share,
        netIncomePerEbt: r.net_income_per_ebt,
        ebtPerEbit: r.ebt_per_ebit,
        priceToFairValue: r.price_to_fair_value,
        debtToMarketCap: r.debt_to_market_cap,
        effectiveTaxRate: r.effective_tax_rate,
        enterpriseValueMultiple: r.enterprise_value_multiple,
    };
}
function transformKeyMetrics(r) {
    return {
        symbol: r.symbol,
        date: r.date,
        fiscalYear: r.fiscal_year,
        period: r.period,
        reportedCurrency: r.reported_currency,
        marketCap: r.market_cap,
        enterpriseValue: r.enterprise_value,
        evToSales: r.ev_to_sales,
        evToOperatingCashFlow: r.ev_to_operating_cash_flow,
        evToFreeCashFlow: r.ev_to_free_cash_flow,
        evToEbitda: r.ev_to_ebitda,
        netDebtToEbitda: r.net_debt_to_ebitda,
        currentRatio: r.current_ratio,
        incomeQuality: r.income_quality,
        grahamNumber: r.graham_number,
        grahamNetNet: r.graham_net_net,
        taxBurden: r.tax_burden,
        interestBurden: r.interest_burden,
        workingCapital: r.working_capital,
        investedCapital: r.invested_capital,
        returnOnAssets: r.return_on_assets,
        operatingReturnOnAssets: r.operating_return_on_assets,
        returnOnTangibleAssets: r.return_on_tangible_assets,
        returnOnEquity: r.return_on_equity,
        returnOnInvestedCapital: r.return_on_invested_capital,
        returnOnCapitalEmployed: r.return_on_capital_employed,
        earningsYield: r.earnings_yield,
        freeCashFlowYield: r.free_cash_flow_yield,
        capexToOperatingCashFlow: r.capex_to_operating_cash_flow,
        capexToDepreciation: r.capex_to_depreciation,
        capexToRevenue: r.capex_to_revenue,
        salesGeneralAndAdministrativeToRevenue: r.sales_general_and_administrative_to_revenue,
        researchAndDevelopementToRevenue: r.research_and_developement_to_revenue,
        stockBasedCompensationToRevenue: r.stock_based_compensation_to_revenue,
        intangiblesToTotalAssets: r.intangibles_to_total_assets,
        averageReceivables: r.average_receivables,
        averagePayables: r.average_payables,
        averageInventory: r.average_inventory,
        daysOfSalesOutstanding: r.days_of_sales_outstanding,
        daysOfPayablesOutstanding: r.days_of_payables_outstanding,
        daysOfInventoryOutstanding: r.days_of_inventory_outstanding,
        operatingCycle: r.operating_cycle,
        cashConversionCycle: r.cash_conversion_cycle,
        freeCashFlowToEquity: r.free_cash_flow_to_equity,
        freeCashFlowToFirm: r.free_cash_flow_to_firm,
        tangibleAssetValue: r.tangible_asset_value,
        netCurrentAssetValue: r.net_current_asset_value,
    };
}
function transformKeyMetricsTTM(r) {
    return {
        symbol: r.symbol,
        snapshotDate: r.snapshot_date,
        marketCap: r.market_cap,
        enterpriseValue: r.enterprise_value,
        evToSales: r.ev_to_sales,
        evToOperatingCashFlow: r.ev_to_operating_cash_flow,
        evToFreeCashFlow: r.ev_to_free_cash_flow,
        evToEbitda: r.ev_to_ebitda,
        netDebtToEbitda: r.net_debt_to_ebitda,
        currentRatio: r.current_ratio,
        incomeQuality: r.income_quality,
        grahamNumber: r.graham_number,
        grahamNetNet: r.graham_net_net,
        taxBurden: r.tax_burden,
        interestBurden: r.interest_burden,
        workingCapital: r.working_capital,
        investedCapital: r.invested_capital,
        returnOnAssets: r.return_on_assets,
        operatingReturnOnAssets: r.operating_return_on_assets,
        returnOnTangibleAssets: r.return_on_tangible_assets,
        returnOnEquity: r.return_on_equity,
        returnOnInvestedCapital: r.return_on_invested_capital,
        returnOnCapitalEmployed: r.return_on_capital_employed,
        earningsYield: r.earnings_yield,
        freeCashFlowYield: r.free_cash_flow_yield,
        capexToOperatingCashFlow: r.capex_to_operating_cash_flow,
        capexToDepreciation: r.capex_to_depreciation,
        capexToRevenue: r.capex_to_revenue,
        salesGeneralAndAdministrativeToRevenue: r.sales_general_and_administrative_to_revenue,
        researchAndDevelopementToRevenue: r.research_and_developement_to_revenue,
        stockBasedCompensationToRevenue: r.stock_based_compensation_to_revenue,
        intangiblesToTotalAssets: r.intangibles_to_total_assets,
        averageReceivables: r.average_receivables,
        averagePayables: r.average_payables,
        averageInventory: r.average_inventory,
        daysOfSalesOutstanding: r.days_of_sales_outstanding,
        daysOfPayablesOutstanding: r.days_of_payables_outstanding,
        daysOfInventoryOutstanding: r.days_of_inventory_outstanding,
        operatingCycle: r.operating_cycle,
        cashConversionCycle: r.cash_conversion_cycle,
        freeCashFlowToEquity: r.free_cash_flow_to_equity,
        freeCashFlowToFirm: r.free_cash_flow_to_firm,
        tangibleAssetValue: r.tangible_asset_value,
        netCurrentAssetValue: r.net_current_asset_value,
    };
}
function transformGrowthMetrics(r) {
    return {
        symbol: r.symbol,
        date: r.date,
        fiscalYear: r.fiscal_year,
        period: r.period,
        reportedCurrency: r.reported_currency,
        revenueGrowth: r.revenue_growth,
        grossProfitGrowth: r.gross_profit_growth,
        ebitGrowth: r.ebit_growth,
        operatingIncomeGrowth: r.operating_income_growth,
        netIncomeGrowth: r.net_income_growth,
        epsGrowth: r.eps_growth,
        epsDilutedGrowth: r.eps_diluted_growth,
        weightedAverageSharesGrowth: r.weighted_average_shares_growth,
        weightedAverageSharesDilutedGrowth: r.weighted_average_shares_diluted_growth,
        dividendsPerShareGrowth: r.dividends_per_share_growth,
        operatingCashFlowGrowth: r.operating_cash_flow_growth,
        receivablesGrowth: r.receivables_growth,
        inventoryGrowth: r.inventory_growth,
        assetGrowth: r.asset_growth,
        bookValuePerShareGrowth: r.book_value_per_share_growth,
        debtGrowth: r.debt_growth,
        rdExpenseGrowth: r.rd_expense_growth,
        sgaExpensesGrowth: r.sga_expenses_growth,
        freeCashFlowGrowth: r.free_cash_flow_growth,
        ebitdaGrowth: r.ebitda_growth,
        growthCapitalExpenditure: r.growth_capital_expenditure,
        tenYRevenueGrowthPerShare: r.ten_y_revenue_growth_per_share,
        fiveYRevenueGrowthPerShare: r.five_y_revenue_growth_per_share,
        threeYRevenueGrowthPerShare: r.three_y_revenue_growth_per_share,
        tenYOperatingCfGrowthPerShare: r.ten_y_operating_cf_growth_per_share,
        fiveYOperatingCfGrowthPerShare: r.five_y_operating_cf_growth_per_share,
        threeYOperatingCfGrowthPerShare: r.three_y_operating_cf_growth_per_share,
        tenYNetIncomeGrowthPerShare: r.ten_y_net_income_growth_per_share,
        fiveYNetIncomeGrowthPerShare: r.five_y_net_income_growth_per_share,
        threeYNetIncomeGrowthPerShare: r.three_y_net_income_growth_per_share,
        tenYShareholdersEquityGrowthPerShare: r.ten_y_shareholders_equity_growth_per_share,
        fiveYShareholdersEquityGrowthPerShare: r.five_y_shareholders_equity_growth_per_share,
        threeYShareholdersEquityGrowthPerShare: r.three_y_shareholders_equity_growth_per_share,
        tenYDividendPerShareGrowthPerShare: r.ten_y_dividend_per_share_growth_per_share,
        fiveYDividendPerShareGrowthPerShare: r.five_y_dividend_per_share_growth_per_share,
        threeYDividendPerShareGrowthPerShare: r.three_y_dividend_per_share_growth_per_share,
        tenYBottomLineNetIncomeGrowthPerShare: r.ten_y_bottom_line_net_income_growth_per_share,
        fiveYBottomLineNetIncomeGrowthPerShare: r.five_y_bottom_line_net_income_growth_per_share,
        threeYBottomLineNetIncomeGrowthPerShare: r.three_y_bottom_line_net_income_growth_per_share,
    };
}
function transformEnterpriseValue(r) {
    return {
        symbol: r.symbol,
        date: r.date,
        stockPrice: r.stock_price,
        numberOfShares: r.number_of_shares,
        marketCapitalization: r.market_capitalization,
        minusCashAndCashEquivalents: r.minus_cash_and_cash_equivalents,
        addTotalDebt: r.add_total_debt,
        enterpriseValue: r.enterprise_value,
    };
}
function transformDCFValuation(r) {
    return {
        symbol: r.symbol,
        snapshotDate: r.snapshot_date,
        flavor: r.flavor,
        dcf: r.dcf,
        stockPrice: r.stock_price,
    };
}
function transformOwnerEarnings(r) {
    return {
        symbol: r.symbol,
        date: r.date,
        fiscalYear: r.fiscal_year,
        period: r.period,
        reportedCurrency: r.reported_currency,
        averagePpe: r.average_ppe,
        maintenanceCapex: r.maintenance_capex,
        ownersEarnings: r.owners_earnings,
        growthCapex: r.growth_capex,
        ownersEarningsPerShare: r.owners_earnings_per_share,
    };
}
function transformFinancialScores(r) {
    return {
        symbol: r.symbol,
        snapshotDate: r.snapshot_date,
        reportedCurrency: r.reported_currency,
        altmanZScore: r.altman_z_score,
        piotroskiScore: r.piotroski_score,
        workingCapital: r.working_capital,
        totalAssets: r.total_assets,
        retainedEarnings: r.retained_earnings,
        ebit: r.ebit,
        marketCap: r.market_cap,
        totalLiabilities: r.total_liabilities,
        revenue: r.revenue,
    };
}
// ── Query functions ──
/**
 * Get financial ratios for a symbol (per-period: annual or quarterly).
 */
export async function getFinancialRatios(client, symbol, period, limit = 40) {
    let periodClause = '';
    if (period) {
        periodClause = `AND period = '${period}'`;
    }
    const sql = `
    SELECT
      symbol, toString(date) AS date, fiscal_year, period, reported_currency,
      gross_profit_margin, ebit_margin, ebitda_margin, operating_profit_margin,
      pretax_profit_margin, continuous_operations_profit_margin, net_profit_margin,
      bottom_line_profit_margin, receivables_turnover, payables_turnover,
      inventory_turnover, fixed_asset_turnover, asset_turnover, current_ratio,
      quick_ratio, solvency_ratio, cash_ratio, price_to_earnings_ratio,
      price_to_earnings_growth_ratio, forward_price_to_earnings_growth_ratio,
      price_to_book_ratio, price_to_sales_ratio, price_to_free_cash_flow_ratio,
      price_to_operating_cash_flow_ratio, debt_to_assets_ratio, debt_to_equity_ratio,
      debt_to_capital_ratio, long_term_debt_to_capital_ratio, financial_leverage_ratio,
      working_capital_turnover_ratio, operating_cash_flow_ratio,
      operating_cash_flow_sales_ratio, free_cash_flow_operating_cash_flow_ratio,
      debt_service_coverage_ratio, interest_coverage_ratio,
      short_term_operating_cash_flow_coverage_ratio, operating_cash_flow_coverage_ratio,
      capital_expenditure_coverage_ratio, dividend_paid_and_capex_coverage_ratio,
      dividend_payout_ratio, dividend_yield, dividend_yield_percentage,
      revenue_per_share, net_income_per_share, interest_debt_per_share, cash_per_share,
      book_value_per_share, tangible_book_value_per_share, shareholders_equity_per_share,
      operating_cash_flow_per_share, capex_per_share, free_cash_flow_per_share,
      dividend_per_share, net_income_per_ebt, ebt_per_ebit, price_to_fair_value,
      debt_to_market_cap, effective_tax_rate, enterprise_value_multiple
    FROM financial_ratios
    WHERE symbol = '${escSymbol(symbol)}' ${periodClause}
    ORDER BY date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformFinancialRatios);
}
/**
 * Get TTM financial ratios for a symbol.
 */
export async function getFinancialRatiosTTM(client, symbol) {
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date,
      gross_profit_margin, ebit_margin, ebitda_margin, operating_profit_margin,
      pretax_profit_margin, continuous_operations_profit_margin, net_profit_margin,
      bottom_line_profit_margin, receivables_turnover, payables_turnover,
      inventory_turnover, fixed_asset_turnover, asset_turnover, current_ratio,
      quick_ratio, solvency_ratio, cash_ratio, price_to_earnings_ratio,
      price_to_earnings_growth_ratio, forward_price_to_earnings_growth_ratio,
      price_to_book_ratio, price_to_sales_ratio, price_to_free_cash_flow_ratio,
      price_to_operating_cash_flow_ratio, debt_to_assets_ratio, debt_to_equity_ratio,
      debt_to_capital_ratio, long_term_debt_to_capital_ratio, financial_leverage_ratio,
      working_capital_turnover_ratio, operating_cash_flow_ratio,
      operating_cash_flow_sales_ratio, free_cash_flow_operating_cash_flow_ratio,
      debt_service_coverage_ratio, interest_coverage_ratio,
      short_term_operating_cash_flow_coverage_ratio, operating_cash_flow_coverage_ratio,
      capital_expenditure_coverage_ratio, dividend_paid_and_capex_coverage_ratio,
      dividend_payout_ratio, dividend_yield, enterprise_value,
      revenue_per_share, net_income_per_share, interest_debt_per_share, cash_per_share,
      book_value_per_share, tangible_book_value_per_share, shareholders_equity_per_share,
      operating_cash_flow_per_share, capex_per_share, free_cash_flow_per_share,
      dividend_per_share, net_income_per_ebt, ebt_per_ebit, price_to_fair_value,
      debt_to_market_cap, effective_tax_rate, enterprise_value_multiple
    FROM financial_ratios_ttm
    WHERE symbol = '${escSymbol(symbol)}'
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformFinancialRatiosTTM(row) : null;
}
/**
 * Get key metrics for a symbol (per-period).
 */
export async function getKeyMetrics(client, symbol, period, limit = 40) {
    let periodClause = '';
    if (period) {
        periodClause = `AND period = '${period}'`;
    }
    const sql = `
    SELECT
      symbol, toString(date) AS date, fiscal_year, period, reported_currency,
      market_cap, enterprise_value, ev_to_sales, ev_to_operating_cash_flow,
      ev_to_free_cash_flow, ev_to_ebitda, net_debt_to_ebitda, current_ratio,
      income_quality, graham_number, graham_net_net, tax_burden, interest_burden,
      working_capital, invested_capital, return_on_assets, operating_return_on_assets,
      return_on_tangible_assets, return_on_equity, return_on_invested_capital,
      return_on_capital_employed, earnings_yield, free_cash_flow_yield,
      capex_to_operating_cash_flow, capex_to_depreciation, capex_to_revenue,
      sales_general_and_administrative_to_revenue, research_and_developement_to_revenue,
      stock_based_compensation_to_revenue, intangibles_to_total_assets,
      average_receivables, average_payables, average_inventory,
      days_of_sales_outstanding, days_of_payables_outstanding,
      days_of_inventory_outstanding, operating_cycle, cash_conversion_cycle,
      free_cash_flow_to_equity, free_cash_flow_to_firm,
      tangible_asset_value, net_current_asset_value
    FROM key_metrics
    WHERE symbol = '${escSymbol(symbol)}' ${periodClause}
    ORDER BY date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformKeyMetrics);
}
/**
 * Get TTM key metrics for a symbol.
 */
export async function getKeyMetricsTTM(client, symbol) {
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date,
      market_cap, enterprise_value, ev_to_sales, ev_to_operating_cash_flow,
      ev_to_free_cash_flow, ev_to_ebitda, net_debt_to_ebitda, current_ratio,
      income_quality, graham_number, graham_net_net, tax_burden, interest_burden,
      working_capital, invested_capital, return_on_assets, operating_return_on_assets,
      return_on_tangible_assets, return_on_equity, return_on_invested_capital,
      return_on_capital_employed, earnings_yield, free_cash_flow_yield,
      capex_to_operating_cash_flow, capex_to_depreciation, capex_to_revenue,
      sales_general_and_administrative_to_revenue, research_and_developement_to_revenue,
      stock_based_compensation_to_revenue, intangibles_to_total_assets,
      average_receivables, average_payables, average_inventory,
      days_of_sales_outstanding, days_of_payables_outstanding,
      days_of_inventory_outstanding, operating_cycle, cash_conversion_cycle,
      free_cash_flow_to_equity, free_cash_flow_to_firm,
      tangible_asset_value, net_current_asset_value
    FROM key_metrics_ttm
    WHERE symbol = '${escSymbol(symbol)}'
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformKeyMetricsTTM(row) : null;
}
/**
 * Get growth metrics (YoY and multi-year CAGR) for a symbol.
 */
export async function getGrowthMetrics(client, symbol, period, limit = 40) {
    let periodClause = '';
    if (period) {
        periodClause = `AND period = '${period}'`;
    }
    const sql = `
    SELECT
      symbol, toString(date) AS date, fiscal_year, period, reported_currency,
      revenue_growth, gross_profit_growth, ebit_growth, operating_income_growth,
      net_income_growth, eps_growth, eps_diluted_growth,
      weighted_average_shares_growth, weighted_average_shares_diluted_growth,
      dividends_per_share_growth, operating_cash_flow_growth,
      receivables_growth, inventory_growth, asset_growth, book_value_per_share_growth,
      debt_growth, rd_expense_growth, sga_expenses_growth,
      free_cash_flow_growth, ebitda_growth, growth_capital_expenditure,
      ten_y_revenue_growth_per_share, five_y_revenue_growth_per_share,
      three_y_revenue_growth_per_share, ten_y_operating_cf_growth_per_share,
      five_y_operating_cf_growth_per_share, three_y_operating_cf_growth_per_share,
      ten_y_net_income_growth_per_share, five_y_net_income_growth_per_share,
      three_y_net_income_growth_per_share, ten_y_shareholders_equity_growth_per_share,
      five_y_shareholders_equity_growth_per_share, three_y_shareholders_equity_growth_per_share,
      ten_y_dividend_per_share_growth_per_share, five_y_dividend_per_share_growth_per_share,
      three_y_dividend_per_share_growth_per_share, ten_y_bottom_line_net_income_growth_per_share,
      five_y_bottom_line_net_income_growth_per_share, three_y_bottom_line_net_income_growth_per_share
    FROM growth_metrics
    WHERE symbol = '${escSymbol(symbol)}' ${periodClause}
    ORDER BY date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformGrowthMetrics);
}
/**
 * Get enterprise value history for a symbol.
 */
export async function getEnterpriseValue(client, symbol, start, end) {
    const dateClause = dateFilter('date', start, end);
    const sql = `
    SELECT
      symbol, toString(date) AS date, stock_price, number_of_shares,
      market_capitalization, minus_cash_and_cash_equivalents,
      add_total_debt, enterprise_value
    FROM enterprise_value
    WHERE symbol = '${escSymbol(symbol)}' ${dateClause}
    ORDER BY date DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(transformEnterpriseValue);
}
/**
 * Get DCF valuation for a symbol.
 * The 'flavor' parameter filters by valuation type: 'basic' or 'levered'.
 */
export async function getDCFValuation(client, symbol, flavor) {
    let flavorClause = '';
    if (flavor) {
        flavorClause = `AND flavor = '${flavor}'`;
    }
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date, flavor, dcf, stock_price
    FROM dcf_valuation
    WHERE symbol = '${escSymbol(symbol)}' ${flavorClause}
    ORDER BY snapshot_date DESC, flavor
  `;
    const result = await client.query(sql);
    return result.rows.map(transformDCFValuation);
}
/**
 * Get latest DCF valuation for a symbol.
 */
export async function getLatestDCFValuation(client, symbol, flavor) {
    let flavorClause = '';
    if (flavor) {
        flavorClause = `AND flavor = '${flavor}'`;
    }
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date, flavor, dcf, stock_price
    FROM dcf_valuation
    WHERE symbol = '${escSymbol(symbol)}' ${flavorClause}
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformDCFValuation(row) : null;
}
/**
 * Get owner earnings (Buffett-style) for a symbol.
 */
export async function getOwnerEarnings(client, symbol, period, limit = 40) {
    let periodClause = '';
    if (period) {
        periodClause = `AND period = '${period}'`;
    }
    const sql = `
    SELECT
      symbol, toString(date) AS date, fiscal_year, period, reported_currency,
      average_ppe, maintenance_capex, owners_earnings, growth_capex,
      owners_earnings_per_share
    FROM owner_earnings
    WHERE symbol = '${escSymbol(symbol)}' ${periodClause}
    ORDER BY date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformOwnerEarnings);
}
/**
 * Get financial scores (Altman Z-Score, Piotroski F-Score) for a symbol.
 */
export async function getFinancialScores(client, symbol) {
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date, reported_currency,
      altman_z_score, piotroski_score, working_capital, total_assets,
      retained_earnings, ebit, market_cap, total_liabilities, revenue
    FROM financial_scores
    WHERE symbol = '${escSymbol(symbol)}'
    ORDER BY snapshot_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformFinancialScores(row) : null;
}
/**
 * Get historical financial scores for a symbol.
 */
export async function getFinancialScoresHistory(client, symbol, limit = 20) {
    const sql = `
    SELECT
      symbol, toString(snapshot_date) AS snapshot_date, reported_currency,
      altman_z_score, piotroski_score, working_capital, total_assets,
      retained_earnings, ebit, market_cap, total_liabilities, revenue
    FROM financial_scores
    WHERE symbol = '${escSymbol(symbol)}'
    ORDER BY snapshot_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformFinancialScores);
}
//# sourceMappingURL=metrics.js.map