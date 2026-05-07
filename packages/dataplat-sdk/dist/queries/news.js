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
function transform(r) {
    return {
        ticker: r.ticker,
        publishedAt: r.published_at,
        category: r.category,
        publisher: r.publisher,
        site: r.site,
        title: r.title,
        text: r.text,
        url: r.url,
        imageUrl: r.image_url,
    };
}
/**
 * Get news articles for a specific ticker, optionally filtered by category and date range.
 */
export async function getNewsByTicker(client, params) {
    const limit = params.limit ?? 50;
    const categoryFilter = params.category
        ? `AND category = '${escSymbol(params.category)}'`
        : '';
    const sql = `
    SELECT ticker, toString(published_at) AS published_at, category, publisher, site,
           title, text, url, image_url
    FROM news_articles
    WHERE ticker = '${escSymbol(params.ticker)}'
      ${categoryFilter}
      ${dateFilter('published_at', params.start, params.end)}
    ORDER BY published_at DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transform);
}
/**
 * Get the latest news articles across all tickers (or filtered by category).
 */
export async function getLatestNews(client, params = {}) {
    const limit = params.limit ?? 50;
    const categoryFilter = params.category
        ? `WHERE category = '${escSymbol(params.category)}'`
        : '';
    const sql = `
    SELECT ticker, toString(published_at) AS published_at, category, publisher, site,
           title, text, url, image_url
    FROM news_articles
    ${categoryFilter}
    ORDER BY published_at DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transform);
}
/**
 * Count of articles per ticker over a date window — useful for spotting news bursts.
 */
export async function getNewsCountByTicker(client, params) {
    const tickerList = params.tickers
        .map((t) => `'${escSymbol(t)}'`)
        .join(',');
    const sql = `
    SELECT ticker, count() AS count
    FROM news_articles
    WHERE ticker IN (${tickerList})
      ${dateFilter('published_at', params.start, params.end)}
    GROUP BY ticker
    ORDER BY count DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
//# sourceMappingURL=news.js.map