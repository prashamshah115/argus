function escSymbol(s) {
    return s.replace(/'/g, "\\'");
}
// ── Transform functions ──
function transformETFInfo(r) {
    return {
        symbol: r.symbol,
        name: r.name,
        description: r.description,
        isin: r.isin,
        cusip: r.cusip,
        domicile: r.domicile,
        etfCompany: r.etf_company,
        assetClass: r.asset_class,
        isActivelyTrading: r.is_actively_trading,
        expenseRatio: r.expense_ratio,
        assetsUnderManagement: r.assets_under_management,
        avgVolume: r.avg_volume,
        inceptionDate: r.inception_date,
        nav: r.nav,
        navCurrency: r.nav_currency,
        holdingsCount: r.holdings_count,
        website: r.website,
    };
}
function transformETFHolding(r) {
    return {
        etfSymbol: r.etf_symbol,
        asOfDate: r.as_of_date,
        holdingSymbol: r.holding_symbol,
        holdingName: r.holding_name,
        isin: r.isin,
        cusip: r.cusip,
        sharesNumber: r.shares_number,
        weightPercentage: r.weight_percentage,
        marketValue: r.market_value,
    };
}
function transformETFSectorWeighting(r) {
    return {
        etfSymbol: r.etf_symbol,
        asOfDate: r.as_of_date,
        sector: r.sector,
        weightPercentage: r.weight_percentage,
    };
}
function transformETFCountryWeighting(r) {
    return {
        etfSymbol: r.etf_symbol,
        asOfDate: r.as_of_date,
        country: r.country,
        weightPercentage: r.weight_percentage,
    };
}
function transformETFAssetExposure(r) {
    return {
        holdingSymbol: r.holding_symbol,
        etfSymbol: r.etf_symbol,
        asOfDate: r.as_of_date,
        sharesNumber: r.shares_number,
        weightPercentage: r.weight_percentage,
        marketValue: r.market_value,
    };
}
// ── Query functions ──
/**
 * Get ETF info/metadata for a single symbol.
 */
export async function getETFInfo(client, symbol) {
    const sql = `
    SELECT
      symbol, name, description, isin, cusip, domicile,
      etf_company, asset_class, is_actively_trading,
      expense_ratio, assets_under_management, avg_volume,
      toString(inception_date) AS inception_date,
      nav, nav_currency, holdings_count, website
    FROM etf_info
    WHERE symbol = '${escSymbol(symbol)}'
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformETFInfo(row) : null;
}
/**
 * Get ETF info for multiple symbols.
 */
export async function getETFInfoMulti(client, symbols) {
    if (symbols.length === 0)
        return [];
    const symbolList = symbols.map((s) => `'${escSymbol(s)}'`).join(', ');
    const sql = `
    SELECT
      symbol, name, description, isin, cusip, domicile,
      etf_company, asset_class, is_actively_trading,
      expense_ratio, assets_under_management, avg_volume,
      toString(inception_date) AS inception_date,
      nav, nav_currency, holdings_count, website
    FROM etf_info
    WHERE symbol IN (${symbolList})
    ORDER BY symbol
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFInfo);
}
/**
 * Search ETFs by name or symbol.
 */
export async function searchETFs(client, query, limit = 50) {
    const escaped = query.replace(/'/g, "\\'").replace(/%/g, '\\%');
    const sql = `
    SELECT
      symbol, name, description, isin, cusip, domicile,
      etf_company, asset_class, is_actively_trading,
      expense_ratio, assets_under_management, avg_volume,
      toString(inception_date) AS inception_date,
      nav, nav_currency, holdings_count, website
    FROM etf_info
    WHERE symbol ILIKE '%${escaped}%' OR name ILIKE '%${escaped}%'
    ORDER BY assets_under_management DESC NULLS LAST
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFInfo);
}
/**
 * Get holdings for an ETF.
 * Returns latest snapshot by default.
 */
export async function getETFHoldings(client, etfSymbol, asOfDate) {
    let dateClause = '';
    if (asOfDate) {
        dateClause = `AND as_of_date = '${asOfDate}'`;
    }
    else {
        // Get latest snapshot
        dateClause = `AND as_of_date = (
      SELECT max(as_of_date)
      FROM etf_holdings
      WHERE etf_symbol = '${escSymbol(etfSymbol)}'
    )`;
    }
    const sql = `
    SELECT
      etf_symbol,
      toString(as_of_date) AS as_of_date,
      holding_symbol, holding_name, isin, cusip,
      shares_number, weight_percentage, market_value
    FROM etf_holdings
    WHERE etf_symbol = '${escSymbol(etfSymbol)}' ${dateClause}
    ORDER BY weight_percentage DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFHolding);
}
/**
 * Get sector weightings for an ETF.
 */
export async function getETFSectorWeightings(client, etfSymbol, asOfDate) {
    let dateClause = '';
    if (asOfDate) {
        dateClause = `AND as_of_date = '${asOfDate}'`;
    }
    else {
        dateClause = `AND as_of_date = (
      SELECT max(as_of_date)
      FROM etf_sector_weightings
      WHERE etf_symbol = '${escSymbol(etfSymbol)}'
    )`;
    }
    // Don't alias toString(as_of_date) AS as_of_date — ClickHouse 25 substitutes
    // the alias into the WHERE clause and breaks the Date-Date comparison.
    // ClickHouse Date renders as ISO 'YYYY-MM-DD' over HTTP by default.
    const sql = `
    SELECT
      etf_symbol,
      as_of_date,
      sector, weight_percentage
    FROM etf_sector_weightings
    WHERE etf_symbol = '${escSymbol(etfSymbol)}' ${dateClause}
    ORDER BY weight_percentage DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFSectorWeighting);
}
/**
 * Get country weightings for an ETF.
 * Note: FMP returns weight as "97.38%" string, schema stores as Float64.
 */
export async function getETFCountryWeightings(client, etfSymbol, asOfDate) {
    let dateClause = '';
    if (asOfDate) {
        dateClause = `AND as_of_date = '${asOfDate}'`;
    }
    else {
        dateClause = `AND as_of_date = (
      SELECT max(as_of_date)
      FROM etf_country_weightings
      WHERE etf_symbol = '${escSymbol(etfSymbol)}'
    )`;
    }
    // See note in getETFSectorWeightings — drop toString alias to avoid
    // ClickHouse 25 alias-substitution into WHERE.
    const sql = `
    SELECT
      etf_symbol,
      as_of_date,
      country, weight_percentage
    FROM etf_country_weightings
    WHERE etf_symbol = '${escSymbol(etfSymbol)}' ${dateClause}
    ORDER BY weight_percentage DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFCountryWeighting);
}
/**
 * Get all ETFs that hold a given asset (reverse lookup).
 * Example: Find all ETFs holding AAPL.
 */
export async function getETFsHoldingAsset(client, holdingSymbol, limit = 100) {
    const sql = `
    SELECT
      holding_symbol,
      etf_symbol,
      toString(as_of_date) AS as_of_date,
      shares_number, weight_percentage, market_value
    FROM etf_asset_exposure
    WHERE holding_symbol = '${escSymbol(holdingSymbol)}'
      AND as_of_date = (
        SELECT max(as_of_date)
        FROM etf_asset_exposure
        WHERE holding_symbol = '${escSymbol(holdingSymbol)}'
      )
    ORDER BY weight_percentage DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformETFAssetExposure);
}
/**
 * List all ETF symbols in the database.
 */
export async function getETFSymbols(client) {
    const sql = `
    SELECT DISTINCT symbol
    FROM etf_info
    ORDER BY symbol
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => r.symbol);
}
//# sourceMappingURL=etf.js.map