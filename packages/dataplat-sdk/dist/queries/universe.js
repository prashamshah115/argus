function esc(s) {
    return s.replace(/'/g, "\\'");
}
function mapRow(r) {
    return {
        ticker: r.ticker,
        name: r.name,
        type: r.type,
        exchange: r.exchange,
        micCode: r.mic_code,
        sector: r.sector,
        sicCode: r.sic_code,
        marketCap: r.market_cap,
        active: r.active,
        description: r.description,
        homepageUrl: r.homepage_url,
        totalEmployees: r.total_employees,
        listDate: r.list_date,
        cik: r.cik,
        sicDescription: r.sic_description,
        addressCity: r.address_city,
        addressState: r.address_state,
    };
}
export async function getUniverse(client, filters) {
    const where = [];
    if (filters?.sector)
        where.push(`sector = '${esc(filters.sector)}'`);
    if (filters?.exchange)
        where.push(`exchange = '${esc(filters.exchange)}'`);
    if (filters?.type)
        where.push(`type = '${esc(filters.type)}'`);
    if (filters?.active !== undefined)
        where.push(`is_actively_trading = ${filters.active ? 1 : 0}`);
    if (filters?.minMarketCap != null)
        where.push(`market_cap >= ${filters.minMarketCap}`);
    if (filters?.maxMarketCap != null)
        where.push(`market_cap <= ${filters.maxMarketCap}`);
    const whereClause = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
    const sql = `
    SELECT
      ticker, name, type, exchange, mic_code, sector, sic_code, market_cap,
      is_actively_trading AS active,
      description, homepage_url, total_employees,
      toString(list_date) AS list_date, cik, sic_description,
      address_city, address_state
    FROM universe FINAL
    ${whereClause}
    ORDER BY ticker
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
export async function searchTickers(client, query, limit = 20) {
    const q = esc(query.toUpperCase());
    const sql = `
    SELECT
      ticker, name, type, exchange, mic_code, sector, sic_code, market_cap,
      is_actively_trading AS active,
      description, homepage_url, total_employees,
      toString(list_date) AS list_date, cik, sic_description,
      address_city, address_state
    FROM universe FINAL
    WHERE ticker LIKE '${q}%' OR upper(name) LIKE '%${q}%'
    ORDER BY
      CASE WHEN ticker = '${q}' THEN 0
           WHEN ticker LIKE '${q}%' THEN 1
           ELSE 2 END,
      market_cap DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
export async function getTicker(client, ticker) {
    const sql = `
    SELECT
      ticker, name, type, exchange, mic_code, sector, sic_code, market_cap,
      is_actively_trading AS active,
      description, homepage_url, total_employees,
      toString(list_date) AS list_date, cik, sic_description,
      address_city, address_state
    FROM universe FINAL
    WHERE ticker = '${esc(ticker)}'
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? mapRow(row) : null;
}
export async function getSectors(client) {
    const sql = `
    SELECT
      sector,
      count() AS tickerCount,
      sum(coalesce(market_cap, 0)) AS totalMarketCap
    FROM universe FINAL
    WHERE sector IS NOT NULL AND sector != ''
    GROUP BY sector
    ORDER BY tickerCount DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
export async function getTickersBySector(client, sector) {
    return getUniverse(client, { sector });
}
//# sourceMappingURL=universe.js.map