// ── Interval routing (v2 schema) ───────────────────────────────────
//
// v2 stores all intraday commodity bars in a single `commodities_ohlcv_intraday`
// table keyed by an `interval` column ('15m'|'1h'|'4h'). Daily lives in
// `v_commodities_ohlcv_daily_merged`. Weekly+ are bucketed on-the-fly from
// daily via toMonday / toStartOfMonth / toStartOfQuarter / toStartOfYear.
// 30m and 2h are not supported in v2 (no upstream provider) — they error out.
/** Stored intervals in commodities_ohlcv_intraday */
const INTRADAY_STORED = ['15m', '1h', '4h'];
/** Aggregated daily-bucket intervals — computed inline */
const DAILY_AGGREGATED = ['1wk', '1mo', '1q', '1yr'];
function bucketExprForDailyAgg(interval) {
    switch (interval) {
        case '1wk': return 'toMonday(date)';
        case '1mo': return 'toStartOfMonth(date)';
        case '1q': return 'toStartOfQuarter(date)';
        case '1yr': return 'toStartOfYear(date)';
        default: throw new Error(`Not a daily-aggregate interval: ${interval}`);
    }
}
// ── Helpers ────────────────────────────────────────────────────────
function dateFilter(col, start, end) {
    const parts = [];
    if (start)
        parts.push(`${col} >= '${start}'`);
    if (end)
        parts.push(`${col} <= '${end}'`);
    return parts.length > 0 ? parts.join(' AND ') : '';
}
function whereClause(...conditions) {
    const valid = conditions.filter(Boolean);
    return valid.length > 0 ? `WHERE ${valid.join(' AND ')}` : '';
}
function mapEnergySpot(r) {
    return {
        date: r.date,
        wtiCrude: r.wti_crude,
        brentCrude: r.brent_crude,
        naturalGas: r.natural_gas,
        gasoline: r.gasoline,
        heatingOil: r.heating_oil,
    };
}
// ── Queries: Energy Spot Prices (EIA) ──────────────────────────────
// v1 had a wide `commodity_prices` table with named energy columns; v2 stores
// every commodity as a per-ticker row in `commodities_ohlcv_daily`. Pivot
// the relevant tickers (CL=F WTI, BZ=F Brent, NG=F NatGas, RB=F Gasoline,
// HO=F Heating Oil) using groupBitOr-style argMax patterns.
const ENERGY_TICKERS = {
    wtiCrude: 'CL=F',
    brentCrude: 'BZ=F',
    naturalGas: 'NG=F',
    gasoline: 'RB=F',
    heatingOil: 'HO=F',
};
const ENERGY_TICKER_LIST = Object.values(ENERGY_TICKERS).map((t) => `'${t}'`).join(',');
export async function getEnergySpotPrices(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      anyIf(close, ticker = 'CL=F') AS wti_crude,
      anyIf(close, ticker = 'BZ=F') AS brent_crude,
      anyIf(close, ticker = 'NG=F') AS natural_gas,
      anyIf(close, ticker = 'RB=F') AS gasoline,
      anyIf(close, ticker = 'HO=F') AS heating_oil
    FROM v_commodities_ohlcv_daily_merged
    WHERE ticker IN (${ENERGY_TICKER_LIST})
    ${dateFilter('date', params?.start, params?.end) ? `AND ${dateFilter('date', params?.start, params?.end)}` : ''}
    GROUP BY date
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map(mapEnergySpot);
}
export async function getEnergySpotLatest(client) {
    // Get the global latest date across the energy basket, then pivot the
    // closes for that date. Two-stage to avoid a nested aggregate.
    const result = await client.query(`
    WITH (
      SELECT max(date) FROM v_commodities_ohlcv_daily_merged
      WHERE ticker IN (${ENERGY_TICKER_LIST})
    ) AS latest_date
    SELECT
      toString(latest_date) AS date,
      anyIf(close, ticker = 'CL=F') AS wti_crude,
      anyIf(close, ticker = 'BZ=F') AS brent_crude,
      anyIf(close, ticker = 'NG=F') AS natural_gas,
      anyIf(close, ticker = 'RB=F') AS gasoline,
      anyIf(close, ticker = 'HO=F') AS heating_oil
    FROM v_commodities_ohlcv_daily_merged
    WHERE ticker IN (${ENERGY_TICKER_LIST})
      AND date = latest_date
  `);
    const row = result.rows[0];
    if (!row || !row.date)
        return null;
    return mapEnergySpot(row);
}
// ── Queries: Commodity Futures OHLCV ───────────────────────────────
export async function getCommodityOHLCV(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT ticker, name, toString(date) AS date, open, high, low, close, toFloat64(volume) AS volume
    FROM v_commodities_ohlcv_daily_merged
    ${whereClause(`ticker = '${esc}'`, dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows;
}
export async function getCommodityOHLCVMulti(client, tickers, params) {
    const inList = tickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(',');
    const sql = `
    SELECT ticker, name, toString(date) AS date, open, high, low, close, toFloat64(volume) AS volume
    FROM v_commodities_ohlcv_daily_merged
    ${whereClause(`ticker IN (${inList})`, dateFilter('date', params?.start, params?.end))}
    ORDER BY ticker, date
  `;
    const result = await client.query(sql);
    return result.rows;
}
export async function getCommodityLatest(client) {
    const result = await client.query(`
    SELECT ticker, name, toString(date) AS date, open, high, low, close, toFloat64(volume) AS volume
    FROM v_commodities_ohlcv_latest
  `);
    return result.rows;
}
export async function getCommodityReturns(client, ticker, params) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    SELECT ticker, name, toString(date) AS date, close, prev_close, return_pct
    FROM v_commodity_returns
    ${whereClause(`ticker = '${esc}'`, dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        ticker: r.ticker,
        name: r.name,
        date: r.date,
        close: r.close,
        prevClose: r.prev_close,
        returnPct: r.return_pct,
    }));
}
/** List all available commodity tickers */
export async function getCommodityTickers(client) {
    const result = await client.query(`
    SELECT DISTINCT ticker FROM v_commodities_ohlcv_daily_merged ORDER BY ticker
  `);
    return result.rows.map((r) => r.ticker);
}
// ── Queries: Brent-WTI Spread ──────────────────────────────────────
export async function getBrentWTISpread(client, params) {
    const sql = `
    SELECT
      toString(date) AS date,
      wti_crude, brent_crude, spread, spread_pct
    FROM v_brent_wti_spread
    ${whereClause(dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        date: r.date,
        wtiCrude: r.wti_crude,
        brentCrude: r.brent_crude,
        spread: r.spread,
        spreadPct: r.spread_pct,
    }));
}
// ── Queries: Petroleum Weekly ──────────────────────────────────────
export async function getPetroleumWeekly(client, params) {
    // v_petroleum_supply_demand exposes only a narrow projection in v2.
    // Compute the wider weekly row inline from eia_petroleum_weekly.
    const sql = `
    WITH data AS (
      SELECT
        date,
        crude_production,
        crude_imports,
        crude_exports,
        crude_imports - crude_exports AS crude_net_imports,
        crude_stocks,
        spr_stocks,
        crude_stocks + spr_stocks AS total_stocks,
        product_supplied,
        gasoline_supplied,
        distillate_supplied,
        jet_fuel_supplied,
        refinery_utilization,
        refinery_inputs,
        CASE WHEN product_supplied > 0
          THEN round((crude_stocks + spr_stocks) / product_supplied * 7, 1)
          ELSE NULL END AS days_of_supply,
        lagInFrame(crude_stocks) OVER (ORDER BY date) AS prev_crude_stocks,
        lagInFrame(spr_stocks) OVER (ORDER BY date) AS prev_spr_stocks
      FROM eia_petroleum_weekly FINAL
    )
    SELECT
      toString(date) AS date,
      crude_production, crude_imports, crude_exports, crude_net_imports,
      crude_stocks, spr_stocks, total_stocks,
      product_supplied, gasoline_supplied, distillate_supplied, jet_fuel_supplied,
      refinery_utilization, refinery_inputs, days_of_supply,
      round(crude_stocks - prev_crude_stocks, 2) AS crude_stocks_wow,
      round(spr_stocks - prev_spr_stocks, 2) AS spr_stocks_wow
    FROM data
    ${whereClause(dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        date: r.date,
        crudeProduction: r.crude_production,
        crudeImports: r.crude_imports,
        crudeExports: r.crude_exports,
        crudeNetImports: r.crude_net_imports,
        crudeStocks: r.crude_stocks,
        sprStocks: r.spr_stocks,
        totalStocks: r.total_stocks,
        productSupplied: r.product_supplied,
        gasolineSupplied: r.gasoline_supplied,
        distillateSupplied: r.distillate_supplied,
        jetFuelSupplied: r.jet_fuel_supplied,
        refineryUtilization: r.refinery_utilization,
        refineryInputs: r.refinery_inputs,
        daysOfSupply: r.days_of_supply,
        crudeStocksWow: r.crude_stocks_wow,
        sprStocksWow: r.spr_stocks_wow,
    }));
}
export async function getPetroleumStocksVs5Yr(client) {
    const result = await client.query(`
    SELECT toString(date) AS date,
      crude_stocks                       AS current_stocks,
      stocks_5yr_avg                     AS five_yr_avg,
      stocks_5yr_low                     AS five_yr_min,
      stocks_5yr_high                    AS five_yr_max,
      crude_stocks - stocks_5yr_avg      AS vs_avg,
      pct_vs_5yr_avg                     AS vs_avg_pct
    FROM v_petroleum_stocks_vs_5yr
    ORDER BY date
  `);
    return result.rows.map((r) => ({
        date: r.date,
        currentStocks: r.current_stocks,
        fiveYrAvg: r.five_yr_avg,
        fiveYrMin: r.five_yr_min,
        fiveYrMax: r.five_yr_max,
        vsAvg: r.vs_avg,
        vsAvgPct: r.vs_avg_pct,
    }));
}
// ── Queries: OPEC & Geopolitical ───────────────────────────────────
export async function getOPECShare(client, params) {
    // v_opec_share is a narrow projection in v2 — compute the wide row inline
    // from eia_petroleum_monthly so we still return per-country production +
    // pct + MoM deltas.
    const sql = `
    WITH data AS (
      SELECT
        date,
        opec_production,
        saudi_production,
        iran_production,
        iraq_production,
        uae_production,
        russia_production,
        us_production,
        world_production,
        lagInFrame(opec_production) OVER (ORDER BY date) AS prev_opec,
        lagInFrame(iran_production) OVER (ORDER BY date) AS prev_iran,
        lagInFrame(us_production) OVER (ORDER BY date) AS prev_us
      FROM eia_petroleum_monthly FINAL
    )
    SELECT
      toString(date) AS date,
      opec_production, saudi_production, iran_production,
      iraq_production, uae_production, russia_production,
      us_production, world_production,
      CASE WHEN world_production > 0 THEN round(saudi_production / world_production * 100, 2) ELSE NULL END AS saudi_pct,
      CASE WHEN world_production > 0 THEN round(iran_production / world_production * 100, 2) ELSE NULL END AS iran_pct,
      CASE WHEN world_production > 0 THEN round(iraq_production / world_production * 100, 2) ELSE NULL END AS iraq_pct,
      CASE WHEN world_production > 0 THEN round(uae_production / world_production * 100, 2) ELSE NULL END AS uae_pct,
      CASE WHEN prev_opec > 0 THEN round((opec_production - prev_opec) / prev_opec * 100, 2) ELSE NULL END AS opec_mom,
      CASE WHEN prev_iran > 0 THEN round((iran_production - prev_iran) / prev_iran * 100, 2) ELSE NULL END AS iran_mom,
      CASE WHEN prev_us > 0 THEN round((us_production - prev_us) / prev_us * 100, 2) ELSE NULL END AS us_mom
    FROM data
    ${whereClause(dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        date: r.date,
        opecProduction: r.opec_production,
        saudiProduction: r.saudi_production,
        iranProduction: r.iran_production,
        iraqProduction: r.iraq_production,
        uaeProduction: r.uae_production,
        russiaProduction: r.russia_production,
        usProduction: r.us_production,
        worldProduction: r.world_production,
        saudiPct: r.saudi_pct,
        iranPct: r.iran_pct,
        iraqPct: r.iraq_pct,
        uaePct: r.uae_pct,
        opecMom: r.opec_mom,
        iranMom: r.iran_mom,
        usMom: r.us_mom,
    }));
}
export async function getPersianGulfDependency(client, params) {
    // v_persian_gulf_dependency is narrow in v2 — compute MoM deltas inline.
    const sql = `
    WITH data AS (
      SELECT
        date,
        imports_persian_gulf,
        imports_total,
        lagInFrame(imports_persian_gulf) OVER (ORDER BY date) AS prev_gulf,
        lagInFrame(imports_total) OVER (ORDER BY date) AS prev_total
      FROM eia_petroleum_monthly FINAL
    )
    SELECT
      toString(date) AS date,
      imports_persian_gulf, imports_total,
      CASE WHEN imports_total > 0 THEN round(imports_persian_gulf / imports_total * 100, 2) ELSE NULL END AS gulf_pct,
      CASE WHEN prev_gulf > 0 THEN round((imports_persian_gulf - prev_gulf) / prev_gulf * 100, 2) ELSE NULL END AS gulf_mom,
      CASE WHEN prev_total > 0 THEN round((imports_total - prev_total) / prev_total * 100, 2) ELSE NULL END AS total_mom
    FROM data
    ${whereClause(dateFilter('date', params?.start, params?.end))}
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        date: r.date,
        importsPersianGulf: r.imports_persian_gulf,
        importsTotal: r.imports_total,
        gulfPct: r.gulf_pct,
        gulfMom: r.gulf_mom,
        totalMom: r.total_mom,
    }));
}
/** Get commodity OHLCV data for a specific interval */
export async function getCommodityOHLCVInterval(client, ticker, interval, params) {
    const esc = ticker.replace(/'/g, "\\'");
    let sql;
    if (INTRADAY_STORED.includes(interval)) {
        // Intraday: read from the single intraday table filtered by interval
        sql = `
      SELECT
        ticker,
        name,
        toString(timestamp) AS time,
        open, high, low, close, toFloat64(volume) AS volume
      FROM commodities_ohlcv_intraday
      ${whereClause(`ticker = '${esc}'`, `interval = '${interval}'`, dateFilter('timestamp', params?.start, params?.end))}
      ORDER BY timestamp
    `;
    }
    else if (interval === '1d') {
        // Daily: read directly from the merged view
        sql = `
      SELECT
        ticker,
        name,
        toString(date) AS time,
        open, high, low, close, toFloat64(volume) AS volume
      FROM v_commodities_ohlcv_daily_merged
      ${whereClause(`ticker = '${esc}'`, dateFilter('date', params?.start, params?.end))}
      ORDER BY date
    `;
    }
    else if (DAILY_AGGREGATED.includes(interval)) {
        // Weekly / monthly / quarterly / yearly: bucket from daily on-the-fly
        const bucket = bucketExprForDailyAgg(interval);
        sql = `
      SELECT
        ticker,
        any(name)                                  AS name,
        toString(${bucket})                        AS time,
        argMin(open, date)                         AS open,
        max(high)                                  AS high,
        min(low)                                   AS low,
        argMax(close, date)                        AS close,
        toFloat64(sum(volume))                     AS volume
      FROM v_commodities_ohlcv_daily_merged
      ${whereClause(`ticker = '${esc}'`, dateFilter('date', params?.start, params?.end))}
      GROUP BY ticker, ${bucket}
      ORDER BY ${bucket}
    `;
    }
    else {
        // 30m / 2h have no source in v2.
        throw new Error(`Interval '${interval}' is not supported in v2. Available: 15m, 1h, 4h, 1d, 1wk, 1mo, 1q, 1yr.`);
    }
    const result = await client.query(sql);
    return result.rows;
}
/** Get latest return for each commodity ticker */
export async function getCommodityLatestReturns(client) {
    // v_commodity_returns is built on a window function (lagInFrame), so combining
    // its output with regular aggregates triggers ILLEGAL_AGGREGATION. Use a
    // row_number filter to pick the latest row per ticker instead.
    const sql = `
    SELECT ticker, name, toString(date) AS date, close, prev_close, return_pct
    FROM (
      SELECT
        ticker, name, date, close, prev_close, return_pct,
        row_number() OVER (PARTITION BY ticker ORDER BY date DESC) AS rn
      FROM v_commodity_returns
    )
    WHERE rn = 1
    ORDER BY ticker
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        ticker: r.ticker,
        name: r.name,
        date: r.date,
        close: r.close,
        prevClose: r.prev_close,
        returnPct: r.return_pct,
    }));
}
/**
 * Compute pairwise correlation matrix for commodity futures.
 * Uses daily close prices over the specified lookback window.
 */
export async function getCommodityCorrelationMatrix(client, tickers, days = 180) {
    // If no tickers provided, get all available
    let tickerList;
    if (!tickers || tickers.length === 0) {
        const allTickers = await getCommodityTickers(client);
        tickerList = allTickers;
    }
    else {
        tickerList = tickers;
    }
    if (tickerList.length < 2)
        return [];
    const list = tickerList.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    WITH daily AS (
      SELECT ticker, date AS day, close
      FROM v_commodities_ohlcv_daily_merged
      WHERE ticker IN (${list})
        AND date >= today() - ${days}
    )
    SELECT
      a.ticker AS tickerA,
      b.ticker AS tickerB,
      round(corr(a.close, b.close), 4) AS correlation
    FROM daily a
    JOIN daily b ON a.day = b.day
    WHERE a.ticker < b.ticker
    GROUP BY a.ticker, b.ticker
    ORDER BY a.ticker, b.ticker
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Compute cross-asset correlation matrix combining commodities and equities.
 * Joins commodity daily closes with equity daily closes for correlation analysis.
 */
export async function getCrossAssetCorrelation(client, commodityTickers, equityTickers, days = 180) {
    if (commodityTickers.length + equityTickers.length < 2)
        return [];
    const commList = commodityTickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const eqList = equityTickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    WITH combined AS (
      SELECT ticker, date AS day, close
      FROM v_commodities_ohlcv_daily_merged
      WHERE ticker IN (${commList})
        AND date >= today() - ${days}
      UNION ALL
      SELECT ticker, day, close
      FROM ohlcv_daily_combined
      WHERE ticker IN (${eqList})
        AND day >= today() - ${days}
    )
    SELECT
      a.ticker AS tickerA,
      b.ticker AS tickerB,
      round(corr(a.close, b.close), 4) AS correlation
    FROM combined a
    JOIN combined b ON a.day = b.day
    WHERE a.ticker < b.ticker
    GROUP BY a.ticker, b.ticker
    ORDER BY a.ticker, b.ticker
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Compute rolling correlation time series between two tickers.
 * Pulls each ticker's daily close from whichever of `commodities_ohlcv` or
 * `ohlcv_daily_combined` has it — supports commodity-commodity, equity-equity, and
 * cross-asset pairs.
 */
export async function getRollingCorrelation(client, tickerA, tickerB, windowDays = 30, lookbackDays = 730) {
    const escA = tickerA.replace(/'/g, "\\'");
    const escB = tickerB.replace(/'/g, "\\'");
    const sql = `
    WITH all_prices AS (
      SELECT ticker, date AS day, close
      FROM v_commodities_ohlcv_daily_merged
      WHERE ticker IN ('${escA}', '${escB}')
        AND date >= today() - ${lookbackDays}
      UNION ALL
      SELECT ticker, day, close
      FROM ohlcv_daily_combined
      WHERE ticker IN ('${escA}', '${escB}')
        AND day >= today() - ${lookbackDays}
    ),
    paired AS (
      SELECT
        a.day AS date,
        a.close AS closeA,
        b.close AS closeB
      FROM all_prices a
      JOIN all_prices b ON a.day = b.day
      WHERE a.ticker = '${escA}' AND b.ticker = '${escB}'
    )
    SELECT
      toString(date) AS date,
      round(corr(closeA, closeB) OVER (
        ORDER BY date
        ROWS BETWEEN ${windowDays - 1} PRECEDING AND CURRENT ROW
      ), 4) AS correlation
    FROM paired
    ORDER BY date
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * For each equity proxy, compute correlation, beta, and recent divergence vs
 * the commodity. Beta = covarSamp(eq, com) / varSamp(com) on daily log returns
 * over the lookback. Divergence is the cumulative residual of the regression
 * over the trailing 5 / 21 trading days. Z-score normalizes the 21d residual
 * by the historical residual stddev × sqrt(21).
 */
export async function getCommodityEquityLinkage(client, commodityTicker, equityTickers, lookbackDays = 365) {
    if (equityTickers.length === 0)
        return [];
    const escCom = commodityTicker.replace(/'/g, "\\'");
    const eqList = equityTickers.map((t) => `'${t.replace(/'/g, "\\'")}'`).join(', ');
    const sql = `
    WITH com_returns AS (
      SELECT
        date AS day,
        log(close / nullIf(lagInFrame(close) OVER (ORDER BY date), 0)) AS log_ret
      FROM v_commodities_ohlcv_daily_merged
      WHERE ticker = '${escCom}'
        AND date >= today() - ${lookbackDays}
    ),
    eq_returns AS (
      SELECT
        ticker,
        day,
        log(close / nullIf(lagInFrame(close) OVER (PARTITION BY ticker ORDER BY day), 0)) AS log_ret
      FROM ohlcv_daily_combined
      WHERE ticker IN (${eqList})
        AND day >= today() - ${lookbackDays}
    ),
    joined AS (
      SELECT
        e.ticker AS ticker,
        e.day AS day,
        c.log_ret AS com_ret,
        e.log_ret AS eq_ret
      FROM eq_returns e
      INNER JOIN com_returns c ON e.day = c.day
      WHERE c.log_ret IS NOT NULL AND e.log_ret IS NOT NULL
    ),
    betas AS (
      SELECT
        ticker,
        corr(com_ret, eq_ret) AS correlation,
        covarSamp(eq_ret, com_ret) / nullIf(varSamp(com_ret), 0) AS beta
      FROM joined
      GROUP BY ticker
    ),
    residuals AS (
      SELECT
        j.ticker AS ticker,
        j.day AS day,
        j.eq_ret AS eq_ret,
        j.com_ret AS com_ret,
        j.eq_ret - b.beta * j.com_ret AS resid
      FROM joined j
      INNER JOIN betas b ON j.ticker = b.ticker
    ),
    resid_stats AS (
      SELECT
        ticker,
        stddevSamp(resid) AS resid_std
      FROM residuals
      GROUP BY ticker
    ),
    recent_5d AS (
      SELECT
        ticker,
        sum(eq_ret) AS eq_5d_ret_raw,
        sum(com_ret) AS com_5d_ret_raw,
        sum(resid) AS resid_5d_raw
      FROM residuals
      WHERE day >= today() - 7
      GROUP BY ticker
    ),
    recent_21d AS (
      SELECT
        ticker,
        sum(eq_ret) AS eq_21d_ret_raw,
        sum(com_ret) AS com_21d_ret_raw,
        sum(resid) AS resid_21d_raw
      FROM residuals
      WHERE day >= today() - 35
      GROUP BY ticker
    )
    SELECT
      b.ticker AS ticker,
      round(b.correlation, 4) AS correlation,
      round(b.beta, 4) AS beta,
      round(r5.eq_5d_ret_raw * 100, 2) AS eq_5d_ret,
      round(r5.com_5d_ret_raw * 100, 2) AS com_5d_ret,
      round(r5.resid_5d_raw * 100, 2) AS divergence_5d_pct,
      round(r21.eq_21d_ret_raw * 100, 2) AS eq_21d_ret,
      round(r21.com_21d_ret_raw * 100, 2) AS com_21d_ret,
      round(r21.resid_21d_raw * 100, 2) AS divergence_21d_pct,
      CASE WHEN rs.resid_std > 0 AND r21.resid_21d_raw IS NOT NULL
        THEN round(r21.resid_21d_raw / (rs.resid_std * sqrt(21)), 2)
        ELSE NULL END AS divergence_z
    FROM betas b
    LEFT JOIN resid_stats rs ON b.ticker = rs.ticker
    LEFT JOIN recent_5d r5 ON b.ticker = r5.ticker
    LEFT JOIN recent_21d r21 ON b.ticker = r21.ticker
    ORDER BY b.ticker
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        ticker: r.ticker,
        correlation: r.correlation,
        beta: r.beta,
        eq5dRet: r.eq_5d_ret,
        com5dRet: r.com_5d_ret,
        divergence5dPct: r.divergence_5d_pct,
        eq21dRet: r.eq_21d_ret,
        com21dRet: r.com_21d_ret,
        divergence21dPct: r.divergence_21d_pct,
        divergenceZ: r.divergence_z,
    }));
}
/**
 * Get top commodity gainers and losers for the most recent trading day.
 * Returns both top N gainers and bottom N losers.
 */
export async function getCommodityMovers(client, limit = 5) {
    const sql = `
    WITH latest AS (
      SELECT
        ticker,
        name,
        close,
        open,
        round((close - open) / open * 100, 2) AS change_pct
      FROM v_commodities_ohlcv_daily_merged
      WHERE date = (SELECT max(date) FROM commodities_ohlcv)
        AND open > 0
    )
    SELECT ticker, name, close, change_pct
    FROM latest
    ORDER BY change_pct DESC
  `;
    const result = await client.query(sql);
    const all = result.rows.map((r) => ({
        ticker: r.ticker,
        name: r.name,
        close: r.close,
        changePct: r.change_pct,
    }));
    const gainers = all.filter((m) => m.changePct > 0).slice(0, limit);
    const losers = all.filter((m) => m.changePct < 0).slice(-limit).reverse();
    return { gainers, losers };
}
/**
 * Compute annualized realized volatility for each commodity over a lookback window.
 * Uses log returns and stddev, annualized by sqrt(252).
 */
export async function getCommodityVolatility(client, days = 30) {
    const sql = `
    SELECT
      ticker,
      name,
      round(stddevPop(log(close / prev_close)) * sqrt(252) * 100, 2) AS volatility
    FROM (
      SELECT
        ticker,
        name,
        close,
        lagInFrame(close) OVER (PARTITION BY ticker ORDER BY date) AS prev_close
      FROM v_commodities_ohlcv_daily_merged
      WHERE date >= today() - ${days}
    )
    WHERE prev_close > 0
    GROUP BY ticker, name
    ORDER BY volatility DESC
  `;
    const result = await client.query(sql);
    return result.rows;
}
/**
 * Calculate crack spread, crush spread, and other key commodity spreads.
 * - Crack spread: 2*RB + 1*HO - 3*CL ($/barrel, simplified 3:2:1 crack)
 * - Crush spread: ZM*0.022 + ZL*0.11 - ZS (soybean processing margin)
 * Returns current value, N-day average, and % vs average.
 */
export async function getCommoditySpreads(client, days = 90) {
    const sql = `
    WITH daily_data AS (
      SELECT
        date,
        sumIf(close, ticker = 'CL=F') AS cl,
        sumIf(close, ticker = 'RB=F') AS rb,
        sumIf(close, ticker = 'HO=F') AS ho,
        sumIf(close, ticker = 'ZS=F') AS zs,
        sumIf(close, ticker = 'ZM=F') AS zm,
        sumIf(close, ticker = 'ZL=F') AS zl,
        sumIf(close, ticker = 'GC=F') AS gold,
        sumIf(close, ticker = 'SI=F') AS silver,
        sumIf(close, ticker = 'NG=F') AS natgas
      FROM v_commodities_ohlcv_daily_merged
      WHERE date >= today() - ${days}
        AND ticker IN ('CL=F', 'RB=F', 'HO=F', 'ZS=F', 'ZM=F', 'ZL=F', 'GC=F', 'SI=F', 'NG=F')
      GROUP BY date
      HAVING cl > 0 AND rb > 0 AND ho > 0
    ),
    spreads AS (
      SELECT
        date,
        -- Crack spread: 2*RB + 1*HO - 3*CL (in $/barrel, RB/HO are $/gallon, 42 gal/barrel)
        round((2 * rb * 42 + ho * 42 - 3 * cl), 2) AS crack_spread,
        -- Crush spread: ZM*0.022 + ZL*0.11 - ZS (cents/bushel)
        CASE WHEN zs > 0 AND zm > 0 AND zl > 0
          THEN round(zm * 0.022 + zl * 0.11 - zs / 100, 2)
          ELSE NULL END AS crush_spread,
        -- Gold/Silver ratio
        CASE WHEN silver > 0 THEN round(gold / silver, 2) ELSE NULL END AS gold_silver_ratio,
        -- Crude/NatGas ratio (energy equivalent)
        CASE WHEN natgas > 0 THEN round(cl / natgas, 2) ELSE NULL END AS crude_natgas_ratio
      FROM daily_data
    ),
    latest AS (
      SELECT * FROM spreads ORDER BY date DESC LIMIT 1
    ),
    avgs AS (
      SELECT
        round(avg(crack_spread), 2) AS avg_crack,
        round(avg(crush_spread), 2) AS avg_crush,
        round(avg(gold_silver_ratio), 2) AS avg_gold_silver,
        round(avg(crude_natgas_ratio), 2) AS avg_crude_natgas
      FROM spreads
    )
    SELECT
      'Crack Spread (3:2:1)' AS name,
      latest.crack_spread AS current_value,
      avgs.avg_crack AS avg_value,
      round((latest.crack_spread - avgs.avg_crack) / avgs.avg_crack * 100, 2) AS pct_vs_avg
    FROM latest, avgs
    WHERE latest.crack_spread IS NOT NULL
    UNION ALL
    SELECT
      'Crush Spread' AS name,
      latest.crush_spread AS current_value,
      avgs.avg_crush AS avg_value,
      round((latest.crush_spread - avgs.avg_crush) / avgs.avg_crush * 100, 2) AS pct_vs_avg
    FROM latest, avgs
    WHERE latest.crush_spread IS NOT NULL AND avgs.avg_crush != 0
    UNION ALL
    SELECT
      'Gold/Silver Ratio' AS name,
      latest.gold_silver_ratio AS current_value,
      avgs.avg_gold_silver AS avg_value,
      round((latest.gold_silver_ratio - avgs.avg_gold_silver) / avgs.avg_gold_silver * 100, 2) AS pct_vs_avg
    FROM latest, avgs
    WHERE latest.gold_silver_ratio IS NOT NULL AND avgs.avg_gold_silver != 0
    UNION ALL
    SELECT
      'Crude/NatGas Ratio' AS name,
      latest.crude_natgas_ratio AS current_value,
      avgs.avg_crude_natgas AS avg_value,
      round((latest.crude_natgas_ratio - avgs.avg_crude_natgas) / avgs.avg_crude_natgas * 100, 2) AS pct_vs_avg
    FROM latest, avgs
    WHERE latest.crude_natgas_ratio IS NOT NULL AND avgs.avg_crude_natgas != 0
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        name: r.name,
        currentValue: r.current_value,
        avgValue: r.avg_value,
        pctVsAvg: r.pct_vs_avg,
    }));
}
/**
 * Get average price by month over N years, plus current year overlay.
 * Useful for identifying seasonal patterns in commodity prices.
 */
export async function getCommoditySeasonality(client, ticker, years = 10) {
    const esc = ticker.replace(/'/g, "\\'");
    const sql = `
    WITH monthly AS (
      SELECT
        toMonth(date) AS month,
        toYear(date) AS year,
        avg(close) AS avg_close_month
      FROM v_commodities_ohlcv_daily_merged
      WHERE ticker = '${esc}'
        AND date >= today() - INTERVAL ${years} YEAR
      GROUP BY month, year
    ),
    historical_avg AS (
      SELECT
        month,
        round(avg(avg_close_month), 4) AS avg_close,
        round(min(avg_close_month), 4) AS min_close,
        round(max(avg_close_month), 4) AS max_close
      FROM monthly
      WHERE year < toYear(today())
      GROUP BY month
    ),
    current_year AS (
      SELECT
        month,
        round(avg_close_month, 4) AS current_year_close
      FROM monthly
      WHERE year = toYear(today())
    )
    SELECT
      h.month,
      h.avg_close,
      h.min_close,
      h.max_close,
      if(c.current_year_close = 0, NULL, c.current_year_close) AS current_year_close
    FROM historical_avg h
    LEFT JOIN current_year c ON h.month = c.month
    ORDER BY h.month
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        month: r.month,
        avgClose: r.avg_close,
        minClose: r.min_close,
        maxClose: r.max_close,
        currentYearClose: r.current_year_close,
    }));
}
/**
 * Calculate key commodity ratios with z-scores for mean reversion signals.
 * Ratios: Gold/Silver, Crude/NatGas, Platinum/Gold, Corn/Wheat, Copper/Gold
 * Returns current ratio, 2-year average, stddev, and z-score.
 */
export async function getCommodityRatios(client, lookbackDays = 730) {
    const sql = `
    WITH daily_ratios AS (
      SELECT
        date,
        sumIf(close, ticker = 'GC=F') AS gold,
        sumIf(close, ticker = 'SI=F') AS silver,
        sumIf(close, ticker = 'CL=F') AS crude,
        sumIf(close, ticker = 'NG=F') AS natgas,
        sumIf(close, ticker = 'PL=F') AS platinum,
        sumIf(close, ticker = 'ZC=F') AS corn,
        sumIf(close, ticker = 'ZW=F') AS wheat,
        sumIf(close, ticker = 'HG=F') AS copper
      FROM v_commodities_ohlcv_daily_merged
      WHERE date >= today() - ${lookbackDays}
        AND ticker IN ('GC=F', 'SI=F', 'CL=F', 'NG=F', 'PL=F', 'ZC=F', 'ZW=F', 'HG=F')
      GROUP BY date
    ),
    ratios AS (
      SELECT
        date,
        CASE WHEN silver > 0 THEN gold / silver ELSE NULL END AS gold_silver,
        CASE WHEN natgas > 0 THEN crude / natgas ELSE NULL END AS crude_natgas,
        CASE WHEN gold > 0 THEN platinum / gold ELSE NULL END AS platinum_gold,
        CASE WHEN wheat > 0 THEN corn / wheat ELSE NULL END AS corn_wheat,
        CASE WHEN gold > 0 THEN copper * 100 / gold ELSE NULL END AS copper_gold -- copper in cents
      FROM daily_ratios
    ),
    stats AS (
      SELECT
        round(avg(gold_silver), 4) AS avg_gs,
        round(stddevPop(gold_silver), 4) AS std_gs,
        round(avg(crude_natgas), 4) AS avg_cn,
        round(stddevPop(crude_natgas), 4) AS std_cn,
        round(avg(platinum_gold), 4) AS avg_pg,
        round(stddevPop(platinum_gold), 4) AS std_pg,
        round(avg(corn_wheat), 4) AS avg_cw,
        round(stddevPop(corn_wheat), 4) AS std_cw,
        round(avg(copper_gold), 4) AS avg_cpg,
        round(stddevPop(copper_gold), 4) AS std_cpg
      FROM ratios
    ),
    latest AS (
      SELECT * FROM ratios ORDER BY date DESC LIMIT 1
    )
    SELECT
      'Gold/Silver' AS name,
      'GC=F' AS ticker_a,
      'SI=F' AS ticker_b,
      round(latest.gold_silver, 2) AS current_ratio,
      stats.avg_gs AS avg_ratio,
      stats.std_gs AS stddev,
      CASE WHEN stats.std_gs > 0
        THEN round((latest.gold_silver - stats.avg_gs) / stats.std_gs, 2)
        ELSE 0 END AS zscore
    FROM latest, stats
    WHERE latest.gold_silver IS NOT NULL

    UNION ALL

    SELECT
      'Crude/NatGas' AS name,
      'CL=F' AS ticker_a,
      'NG=F' AS ticker_b,
      round(latest.crude_natgas, 2) AS current_ratio,
      stats.avg_cn AS avg_ratio,
      stats.std_cn AS stddev,
      CASE WHEN stats.std_cn > 0
        THEN round((latest.crude_natgas - stats.avg_cn) / stats.std_cn, 2)
        ELSE 0 END AS zscore
    FROM latest, stats
    WHERE latest.crude_natgas IS NOT NULL

    UNION ALL

    SELECT
      'Platinum/Gold' AS name,
      'PL=F' AS ticker_a,
      'GC=F' AS ticker_b,
      round(latest.platinum_gold, 4) AS current_ratio,
      stats.avg_pg AS avg_ratio,
      stats.std_pg AS stddev,
      CASE WHEN stats.std_pg > 0
        THEN round((latest.platinum_gold - stats.avg_pg) / stats.std_pg, 2)
        ELSE 0 END AS zscore
    FROM latest, stats
    WHERE latest.platinum_gold IS NOT NULL

    UNION ALL

    SELECT
      'Corn/Wheat' AS name,
      'ZC=F' AS ticker_a,
      'ZW=F' AS ticker_b,
      round(latest.corn_wheat, 4) AS current_ratio,
      stats.avg_cw AS avg_ratio,
      stats.std_cw AS stddev,
      CASE WHEN stats.std_cw > 0
        THEN round((latest.corn_wheat - stats.avg_cw) / stats.std_cw, 2)
        ELSE 0 END AS zscore
    FROM latest, stats
    WHERE latest.corn_wheat IS NOT NULL

    UNION ALL

    SELECT
      'Copper/Gold' AS name,
      'HG=F' AS ticker_a,
      'GC=F' AS ticker_b,
      round(latest.copper_gold, 4) AS current_ratio,
      stats.avg_cpg AS avg_ratio,
      stats.std_cpg AS stddev,
      CASE WHEN stats.std_cpg > 0
        THEN round((latest.copper_gold - stats.avg_cpg) / stats.std_cpg, 2)
        ELSE 0 END AS zscore
    FROM latest, stats
    WHERE latest.copper_gold IS NOT NULL
  `;
    const result = await client.query(sql);
    return result.rows.map((r) => ({
        name: r.name,
        tickerA: r.ticker_a,
        tickerB: r.ticker_b,
        currentRatio: r.current_ratio,
        avgRatio: r.avg_ratio,
        stddev: r.stddev,
        zscore: r.zscore,
    }));
}
//# sourceMappingURL=commodities.js.map