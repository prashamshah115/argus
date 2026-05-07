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
// ── Transform functions ──
function transformExecutive(r) {
    return {
        ticker: r.ticker,
        cik: r.cik,
        filingDate: r.filing_date,
        acceptedDate: r.accepted_date,
        nameAndPosition: r.name_and_position,
        year: r.year,
        salary: r.salary,
        bonus: r.bonus,
        stockAward: r.stock_award,
        optionAward: r.option_award,
        incentivePlanCompensation: r.incentive_plan_compensation,
        allOtherCompensation: r.all_other_compensation,
        total: r.total,
        url: r.url,
    };
}
function transformPeer(r) {
    return {
        ticker: r.ticker,
        peerTicker: r.peer_ticker,
        peerCompanyName: r.peer_company_name,
        peerPrice: r.peer_price,
        peerMarketCap: r.peer_market_cap,
        asOfDate: r.as_of_date,
    };
}
function transformShareFloat(r) {
    return {
        ticker: r.ticker,
        asOfDate: r.as_of_date,
        freeFloatPct: r.free_float_pct,
        floatShares: r.float_shares,
        outstandingShares: r.outstanding_shares,
        filingUrl: r.filing_url,
    };
}
function transformMarketCapHistory(r) {
    return {
        ticker: r.ticker,
        date: r.date,
        marketCap: r.market_cap,
    };
}
function transformMA(r) {
    return {
        acquirerTicker: r.acquirer_ticker,
        acquirerCompanyName: r.acquirer_company_name,
        acquirerCik: r.acquirer_cik,
        targetTicker: r.target_ticker,
        targetCompanyName: r.target_company_name,
        targetCik: r.target_cik,
        transactionDate: r.transaction_date,
        acceptedDate: r.accepted_date,
        transactionValue: r.transaction_value,
        link: r.link,
    };
}
function transformInstitutionalHolder(r) {
    return {
        ticker: r.ticker,
        cik: r.cik,
        filingDate: r.filing_date,
        acceptedDate: r.accepted_date,
        cusip: r.cusip,
        nameOfReportingPerson: r.name_of_reporting_person,
        citizenshipOrPlaceOfOrganization: r.citizenship_or_place_of_organization,
        soleVotingPower: r.sole_voting_power,
        sharedVotingPower: r.shared_voting_power,
        soleDispositivePower: r.sole_dispositive_power,
        sharedDispositivePower: r.shared_dispositive_power,
        amountBeneficiallyOwned: r.amount_beneficially_owned,
        percentOfClass: r.percent_of_class,
        typeOfReportingPerson: r.type_of_reporting_person,
        filingUrl: r.filing_url,
    };
}
// ── Query functions ──
/**
 * Get executive compensation for a company.
 */
export async function getCompanyExecutives(client, ticker, year) {
    let yearClause = '';
    if (year !== undefined) {
        yearClause = `AND year = ${year}`;
    }
    const sql = `
    SELECT
      ticker, cik,
      toString(filing_date) AS filing_date,
      toString(accepted_date) AS accepted_date,
      name_and_position, year,
      salary, bonus, stock_award, option_award,
      incentive_plan_compensation, all_other_compensation, total, url
    FROM company_executives
    WHERE ticker = '${escSymbol(ticker)}' ${yearClause}
    ORDER BY year DESC, total DESC NULLS LAST
  `;
    const result = await client.query(sql);
    return result.rows.map(transformExecutive);
}
/**
 * Get comparable/peer companies for a ticker.
 */
export async function getCompanyPeers(client, ticker) {
    const sql = `
    SELECT
      ticker, peer_ticker, peer_company_name,
      peer_price, peer_market_cap,
      toString(as_of_date) AS as_of_date
    FROM company_peers
    WHERE ticker = '${escSymbol(ticker)}'
      AND as_of_date = (
        SELECT max(as_of_date)
        FROM company_peers
        WHERE ticker = '${escSymbol(ticker)}'
      )
    ORDER BY peer_market_cap DESC NULLS LAST
  `;
    const result = await client.query(sql);
    return result.rows.map(transformPeer);
}
/**
 * Get share float history for a ticker.
 * FMP only provides current snapshot, so table accretes history over time.
 */
export async function getShareFloat(client, ticker, limit = 100) {
    const sql = `
    SELECT
      ticker,
      toString(as_of_date) AS as_of_date,
      free_float_pct, float_shares, outstanding_shares, filing_url
    FROM share_float
    WHERE ticker = '${escSymbol(ticker)}'
    ORDER BY as_of_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformShareFloat);
}
/**
 * Get latest share float snapshot for a ticker.
 */
export async function getLatestShareFloat(client, ticker) {
    const sql = `
    SELECT
      ticker,
      toString(as_of_date) AS as_of_date,
      free_float_pct, float_shares, outstanding_shares, filing_url
    FROM share_float
    WHERE ticker = '${escSymbol(ticker)}'
    ORDER BY as_of_date DESC
    LIMIT 1
  `;
    const result = await client.query(sql);
    const row = result.rows[0];
    return row ? transformShareFloat(row) : null;
}
/**
 * Get daily market cap history for a ticker.
 */
export async function getMarketCapHistory(client, ticker, start, end) {
    const dateClause = dateFilter('date', start, end);
    const sql = `
    SELECT
      ticker,
      toString(date) AS date,
      market_cap
    FROM market_cap_history
    WHERE ticker = '${escSymbol(ticker)}' ${dateClause}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(transformMarketCapHistory);
}
/**
 * Get M&A events involving a company (as acquirer or target).
 */
export async function getMergersAcquisitions(client, ticker, limit = 100) {
    const sql = `
    SELECT
      acquirer_ticker, acquirer_company_name, acquirer_cik,
      target_ticker, target_company_name, target_cik,
      toString(transaction_date) AS transaction_date,
      toString(accepted_date) AS accepted_date,
      transaction_value, link
    FROM mergers_acquisitions
    WHERE acquirer_ticker = '${escSymbol(ticker)}'
       OR target_ticker = '${escSymbol(ticker)}'
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformMA);
}
/**
 * Search M&A events by company name.
 */
export async function searchMergersAcquisitions(client, query, limit = 100) {
    const escaped = query.replace(/'/g, "\\'").replace(/%/g, '\\%');
    const sql = `
    SELECT
      acquirer_ticker, acquirer_company_name, acquirer_cik,
      target_ticker, target_company_name, target_cik,
      toString(transaction_date) AS transaction_date,
      toString(accepted_date) AS accepted_date,
      transaction_value, link
    FROM mergers_acquisitions
    WHERE acquirer_company_name ILIKE '%${escaped}%'
       OR target_company_name ILIKE '%${escaped}%'
    ORDER BY transaction_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformMA);
}
/**
 * Get row-level 13D/13G beneficial ownership filings for a ticker.
 * These are individual institutional holder filings, not summary data.
 *
 * Note: Voting/dispositive power fields are stored as Int64 in ClickHouse.
 * Values may exceed Number.MAX_SAFE_INTEGER for large holders. For precision-
 * critical applications, consider using BigInt or string representation.
 */
export async function getInstitutionalHolders13DG(client, ticker, limit = 100) {
    const sql = `
    SELECT
      ticker, cik,
      toString(filing_date) AS filing_date,
      toString(accepted_date) AS accepted_date,
      cusip, name_of_reporting_person, citizenship_or_place_of_organization,
      sole_voting_power, shared_voting_power,
      sole_dispositive_power, shared_dispositive_power,
      amount_beneficially_owned, percent_of_class,
      type_of_reporting_person, filing_url
    FROM institutional_holders
    WHERE ticker = '${escSymbol(ticker)}'
    ORDER BY filing_date DESC, percent_of_class DESC NULLS LAST
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformInstitutionalHolder);
}
/**
 * Get 13D/13G filings for a specific reporting person across all companies.
 */
export async function getInstitutionalHolderFilings(client, reporterName, limit = 100) {
    const escaped = reporterName.replace(/'/g, "\\'").replace(/%/g, '\\%');
    const sql = `
    SELECT
      ticker, cik,
      toString(filing_date) AS filing_date,
      toString(accepted_date) AS accepted_date,
      cusip, name_of_reporting_person, citizenship_or_place_of_organization,
      sole_voting_power, shared_voting_power,
      sole_dispositive_power, shared_dispositive_power,
      amount_beneficially_owned, percent_of_class,
      type_of_reporting_person, filing_url
    FROM institutional_holders
    WHERE name_of_reporting_person ILIKE '%${escaped}%'
    ORDER BY filing_date DESC
    LIMIT ${limit}
  `;
    const result = await client.query(sql);
    return result.rows.map(transformInstitutionalHolder);
}
//# sourceMappingURL=company.js.map