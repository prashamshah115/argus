function esc(s) {
    return s.replace(/'/g, "\\'");
}
function mapRow(r) {
    return {
        ticker: r.ticker,
        executionDate: r.execution_date,
        splitFrom: r.split_from,
        splitTo: r.split_to,
    };
}
export async function getSplits(client, ticker) {
    const sql = `
    SELECT
      ticker,
      toString(execution_date) AS execution_date,
      split_from,
      split_to
    FROM stock_splits
    WHERE ticker = '${esc(ticker)}'
    ORDER BY execution_date DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
//# sourceMappingURL=splits.js.map