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
function transformSenate(r) {
    return {
        ticker: r.ticker,
        firstName: r.first_name,
        lastName: r.last_name,
        office: r.office,
        transactionDate: r.transaction_date,
        disclosureDate: r.disclosure_date,
        owner: r.owner,
        assetDescription: r.asset_description,
        assetType: r.asset_type,
        transactionType: r.transaction_type,
        amountRange: r.amount_range,
        amountMin: r.amount_min,
        amountMax: r.amount_max,
        comment: r.comment,
        link: r.link,
    };
}
function transformHouse(r) {
    return { ...transformSenate(r), district: r.district };
}
const SENATE_COLS = `ticker, first_name, last_name, office,
  toString(transaction_date) AS transaction_date,
  toString(disclosure_date) AS disclosure_date,
  owner, asset_description, asset_type, transaction_type,
  amount_range, amount_min, amount_max, comment, link`;
const HOUSE_COLS = `${SENATE_COLS}, district`;
/** Senator trades for a specific ticker. */
export async function getSenateTradesByTicker(client, params) {
    const limit = params.limit ?? 100;
    const sql = `
    SELECT ${SENATE_COLS}
    FROM senate_trades
    WHERE ticker = '${escSymbol(params.ticker)}'
      ${dateFilter('transaction_date', params.start, params.end)}
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformSenate);
}
/** Latest senator trades across all tickers. */
export async function getLatestSenateTrades(client, params = {}) {
    const limit = params.limit ?? 100;
    const sql = `
    SELECT ${SENATE_COLS}
    FROM senate_trades
    WHERE 1
      ${dateFilter('transaction_date', params.start, params.end)}
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformSenate);
}
/** House Rep trades for a specific ticker. */
export async function getHouseTradesByTicker(client, params) {
    const limit = params.limit ?? 100;
    const sql = `
    SELECT ${HOUSE_COLS}
    FROM house_trades
    WHERE ticker = '${escSymbol(params.ticker)}'
      ${dateFilter('transaction_date', params.start, params.end)}
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformHouse);
}
/** Latest House Rep trades across all tickers. */
export async function getLatestHouseTrades(client, params = {}) {
    const limit = params.limit ?? 100;
    const sql = `
    SELECT ${HOUSE_COLS}
    FROM house_trades
    WHERE 1
      ${dateFilter('transaction_date', params.start, params.end)}
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformHouse);
}
/** Aggregate gov-trading volume per ticker over a window — bullish bias detection. */
export async function getGovTradingVolume(client, params) {
    const tickerList = params.tickers
        .map((t) => `'${escSymbol(t)}'`)
        .join(',');
    const sql = `
    WITH s AS (
      SELECT ticker,
             countIf(transaction_type LIKE 'Purchase%') AS senate_buy_count,
             countIf(transaction_type LIKE 'Sale%')     AS senate_sell_count
      FROM senate_trades
      WHERE ticker IN (${tickerList})
        ${dateFilter('transaction_date', params.start, params.end)}
      GROUP BY ticker
    ), h AS (
      SELECT ticker,
             countIf(transaction_type LIKE 'Purchase%') AS house_buy_count,
             countIf(transaction_type LIKE 'Sale%')     AS house_sell_count
      FROM house_trades
      WHERE ticker IN (${tickerList})
        ${dateFilter('transaction_date', params.start, params.end)}
      GROUP BY ticker
    )
    SELECT
      coalesce(s.ticker, h.ticker)            AS ticker,
      coalesce(s.senate_buy_count, 0)         AS senateBuyCount,
      coalesce(s.senate_sell_count, 0)        AS senateSellCount,
      coalesce(h.house_buy_count, 0)          AS houseBuyCount,
      coalesce(h.house_sell_count, 0)         AS houseSellCount
    FROM s FULL OUTER JOIN h ON s.ticker = h.ticker
    ORDER BY (senateBuyCount + houseBuyCount) DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
//# sourceMappingURL=gov-trading.js.map