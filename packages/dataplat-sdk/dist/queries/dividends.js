function esc(s) {
    return s.replace(/'/g, "\\'");
}
function mapRow(r) {
    return {
        ticker: r.ticker,
        exDividendDate: r.ex_dividend_date,
        declarationDate: r.declaration_date,
        recordDate: r.record_date,
        payDate: r.pay_date,
        cashAmount: r.cash_amount,
        currency: r.currency,
        frequency: r.frequency,
        dividendType: r.dividend_type,
    };
}
export async function getDividends(client, ticker) {
    const sql = `
    SELECT
      ticker,
      toString(ex_dividend_date) AS ex_dividend_date,
      toString(declaration_date) AS declaration_date,
      toString(record_date) AS record_date,
      toString(pay_date) AS pay_date,
      cash_amount, currency, frequency, dividend_type
    FROM dividends
    WHERE ticker = '${esc(ticker)}'
    ORDER BY ex_dividend_date DESC
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
export async function getDividendCalendar(client, start, end) {
    const sql = `
    SELECT
      ticker,
      toString(ex_dividend_date) AS ex_dividend_date,
      toString(declaration_date) AS declaration_date,
      toString(record_date) AS record_date,
      toString(pay_date) AS pay_date,
      cash_amount, currency, frequency, dividend_type
    FROM dividends
    WHERE ex_dividend_date >= '${start}' AND ex_dividend_date <= '${end}'
    ORDER BY ex_dividend_date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapRow);
}
//# sourceMappingURL=dividends.js.map