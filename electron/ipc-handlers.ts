import type { IpcMain } from 'electron';
import type { DataPlatClient } from '@dataplat/sdk';
import {
  getOHLCV,
  getOHLCVMulti,
  getReturns,
  getLatestPrices,
  getFinancials,
  getMetric,
  getUniverse,
  searchTickers,
  getTicker,
  getSectors,
  getDividends,
  getDividendCalendar,
  getSplits,
  getTreasuryYields,
  getYieldCurve,
  getInflation,
  getLaborMarket,
  getInflationExpectations,
  getOptionChain,
  getExpirations,
  getIVSurface,
  getFlowSurface,
  getIVSkew,
  getGreeksSnapshot,
  getIVHistory,
  getOpenInterestProfile,
  getVolumeProfile,
  getTopMovers,
  getMostActive,
  getSectorPerformance,
  getTreemapData,
  getMomentumVelocity,
  getScreenerData,
  getCorrelationMatrix,
  getSparklines,
  getRotationData,
  getATMIVHistory,
  getIVGauge,
  getPutCallRatio,
  getGEX,
  getIVTermStructure,
  getSkewHistory,
  getUnusualActivity,
  getVolumeGtOI,
  getChainTable,
  getHVvsIV,
  getOIWalls,
  rawQuery,
  getSchema,
  getMarketBreadth,
  get52WeekHighLowCounts,
  get52WeekHighs,
  get52WeekLows,
  getDividendChanges,
  getNotableInsiderBuys,
  getUpcomingDividends,
  getInsiderTrades,
  getInsiderMonthly,
  getInstitutionalHolders,
  getMaterialEvents,
  getSecFilings,
  getDilutionSnapshot,
  getDilutionTimeSeries,
  getEnergySpotPrices,
  getEnergySpotLatest,
  getCommodityOHLCV,
  getCommodityOHLCVMulti,
  getCommodityLatest,
  getCommodityReturns,
  getCommodityTickers,
  getBrentWTISpread,
  getPetroleumWeekly,
  getPetroleumStocksVs5Yr,
  getOPECShare,
  getPersianGulfDependency,
  getCommodityOHLCVInterval,
  getCommodityLatestReturns,
  getCommodityCorrelationMatrix,
  getCrossAssetCorrelation,
  getRollingCorrelation,
  getCommodityEquityLinkage,
  getCommodityMovers,
  getCommodityVolatility,
  getCommoditySpreads,
  getCommoditySeasonality,
  getCommodityRatios,
  // ── v2 Premium domains ─────────────────────────────────────────
  getAnalystEstimates,
  getPriceTargetConsensus,
  getPriceTargetChanges,
  getAnalystGrades,
  getAnalystGradesConsensus,
  getEarningsCalendar,
  getEarningsSurprises,
  getUpcomingEarnings,
  getCOTReports,
  getCOTReportLatest,
  getCOTSymbols,
  getCOTReportsBySector,
  getCOTNetPositioning,
  getSenateTradesByTicker,
  getLatestSenateTrades,
  getHouseTradesByTicker,
  getLatestHouseTrades,
  getGovTradingVolume,
  getNewsByTicker,
  getLatestNews,
  getNewsCountByTicker,
  getCryptoDaily,
  getCryptoDailyMulti,
  getCryptoIntraday,
  getCryptoLatest,
  getCryptoSymbols,
  getForexDaily,
  getForexDailyMulti,
  getForexIntraday,
  getForexLatest,
  getForexSymbols,
  getIndexDaily,
  getIndexDailyMulti,
  getIndexIntraday,
  getIndexLatest,
  getIndexSymbols,
  getETFInfo,
  getETFInfoMulti,
  searchETFs,
  getETFHoldings,
  getETFSectorWeightings,
  getETFCountryWeightings,
  getETFsHoldingAsset,
  getETFSymbols,
  getCompanyExecutives,
  getCompanyPeers,
  getShareFloat,
  getLatestShareFloat,
  getMarketCapHistory,
  getMergersAcquisitions,
  searchMergersAcquisitions,
  getInstitutionalHolders13DG,
  getInstitutionalHolderFilings,
  getFinancialRatios,
  getFinancialRatiosTTM,
  getKeyMetrics,
  getKeyMetricsTTM,
  getGrowthMetrics,
  getEnterpriseValue,
  getDCFValuation,
  getOwnerEarnings,
  getFinancialScores,
  getEIAPetroleumWeeklyLatest,
  getEIAPetroleumMonthly,
  getPetroleumSupplyDemand,
  getSparkline,
  getLatestTradeDate,
  getYieldCurveTimeSeries,
} from '@dataplat/sdk';

/**
 * Register all IPC handlers that bridge renderer → SDK → ClickHouse.
 * Each handler validates input shape and delegates to the SDK.
 */
export function registerIpcHandlers(ipcMain: IpcMain, client: DataPlatClient): void {
  // ── OHLCV ──────────────────────────────────────────────────────
  ipcMain.handle('argus:ohlcv:get', async (_e, params) => {
    return getOHLCV(client, params);
  });

  ipcMain.handle('argus:ohlcv:multi', async (_e, params) => {
    return getOHLCVMulti(client, params);
  });

  ipcMain.handle('argus:ohlcv:returns', async (_e, params) => {
    return getReturns(client, params.tickers, params.start, params.end);
  });

  ipcMain.handle('argus:ohlcv:latest', async (_e, params) => {
    return getLatestPrices(client, params.tickers);
  });

  // ── Financials ─────────────────────────────────────────────────
  ipcMain.handle('argus:financials:get', async (_e, params) => {
    return getFinancials(client, params);
  });

  ipcMain.handle('argus:financials:metric', async (_e, params) => {
    return getMetric(client, params);
  });

  // ── Universe ───────────────────────────────────────────────────
  ipcMain.handle('argus:universe:list', async (_e, filters) => {
    return getUniverse(client, filters);
  });

  ipcMain.handle('argus:universe:search', async (_e, params) => {
    return searchTickers(client, params.query, params.limit);
  });

  ipcMain.handle('argus:universe:detail', async (_e, params) => {
    return getTicker(client, params.ticker);
  });

  ipcMain.handle('argus:universe:sectors', async () => {
    return getSectors(client);
  });

  // ── Dividends ──────────────────────────────────────────────────
  ipcMain.handle('argus:dividends:get', async (_e, params) => {
    return getDividends(client, params.ticker);
  });

  ipcMain.handle('argus:dividends:calendar', async (_e, params) => {
    return getDividendCalendar(client, params.start, params.end);
  });

  // ── Splits ─────────────────────────────────────────────────────
  ipcMain.handle('argus:splits:get', async (_e, params) => {
    return getSplits(client, params.ticker);
  });

  // ── Macro ──────────────────────────────────────────────────────
  ipcMain.handle('argus:macro:yields', async (_e, params) => {
    return getTreasuryYields(client, params);
  });

  ipcMain.handle('argus:macro:yieldcurve', async (_e, params) => {
    return getYieldCurve(client, params.date);
  });

  ipcMain.handle('argus:macro:inflation', async (_e, params) => {
    return getInflation(client, params);
  });

  ipcMain.handle('argus:macro:labor', async (_e, params) => {
    return getLaborMarket(client, params);
  });

  ipcMain.handle('argus:macro:inflexp', async (_e, params) => {
    return getInflationExpectations(client, params);
  });

  // ── Options ────────────────────────────────────────────────────
  ipcMain.handle('argus:options:chain', async (_e, params) => {
    return getOptionChain(client, params);
  });

  ipcMain.handle('argus:options:expirations', async (_e, params) => {
    return getExpirations(client, params.underlying, params.snapshotDate);
  });

  ipcMain.handle('argus:options:ivsurface', async (_e, params) => {
    return getIVSurface(client, params);
  });

  ipcMain.handle('argus:options:ivskew', async (_e, params) => {
    return getIVSkew(client, params);
  });

  ipcMain.handle('argus:options:greeks', async (_e, params) => {
    return getGreeksSnapshot(client, params);
  });

  ipcMain.handle('argus:options:ivhistory', async (_e, params) => {
    return getIVHistory(client, params.underlying, params.strike, params.expiration, params.putCall);
  });

  ipcMain.handle('argus:options:oi', async (_e, params) => {
    return getOpenInterestProfile(client, params);
  });

  ipcMain.handle('argus:options:volume', async (_e, params) => {
    return getVolumeProfile(client, params);
  });

  ipcMain.handle('argus:options:flowsurface', async (_e, params) => {
    return getFlowSurface(client, params);
  });

  // ── Market ─────────────────────────────────────────────
  ipcMain.handle('argus:market:movers', async (_e, params) => {
    return getTopMovers(client, params.direction, params.limit);
  });

  ipcMain.handle('argus:market:active', async (_e, params) => {
    return getMostActive(client, params?.limit);
  });

  ipcMain.handle('argus:market:sectors', async (_e, params) => {
    return getSectorPerformance(client, params?.days);
  });

  ipcMain.handle('argus:market:sparklines', async (_e, params) => {
    return getSparklines(client, params.tickers, params.days);
  });

  ipcMain.handle('argus:market:treemap', async () => {
    return getTreemapData(client);
  });

  ipcMain.handle('argus:market:momentum', async (_e, params) => {
    return getMomentumVelocity(client, params.ticker, params.weeks);
  });

  ipcMain.handle('argus:market:screener', async () => {
    return getScreenerData(client);
  });

  ipcMain.handle('argus:market:correlation', async (_e, params) => {
    return getCorrelationMatrix(client, params.tickers, params.days);
  });

  ipcMain.handle('argus:market:rotation', async (_e, params) => {
    return getRotationData(client, params.tickers, params.windows);
  });

  // ── Derivatives ─────────────────────────────────────────
  ipcMain.handle('argus:deriv:ivhistory', async (_e, params) => {
    return getATMIVHistory(client, params.underlying, params.days);
  });

  ipcMain.handle('argus:deriv:ivgauge', async (_e, params) => {
    return getIVGauge(client, params.underlying);
  });

  ipcMain.handle('argus:deriv:pcratio', async (_e, params) => {
    return getPutCallRatio(client, params.underlying, params.days);
  });

  ipcMain.handle('argus:deriv:gex', async (_e, params) => {
    return getGEX(client, params.underlying, params.snapshotDate);
  });

  ipcMain.handle('argus:deriv:termstructure', async (_e, params) => {
    return getIVTermStructure(client, params.underlying, params.snapshotDate);
  });

  ipcMain.handle('argus:deriv:skew', async (_e, params) => {
    return getSkewHistory(client, params.underlying, params.days);
  });

  ipcMain.handle('argus:deriv:unusual', async (_e, params) => {
    return getUnusualActivity(client, params.underlying, params.minVolRatio, params.minVolume, params.limit);
  });

  ipcMain.handle('argus:deriv:volgtoi', async (_e, params) => {
    return getVolumeGtOI(client, params.underlying, params.minVolume, params.limit);
  });

  ipcMain.handle('argus:deriv:chain', async (_e, params) => {
    return getChainTable(client, params.underlying, params.expiration);
  });

  ipcMain.handle('argus:deriv:hviv', async (_e, params) => {
    return getHVvsIV(client, params.underlying, params.days);
  });

  ipcMain.handle('argus:deriv:oiwalls', async (_e, params) => {
    return getOIWalls(client, params.underlying, params.snapshotDate);
  });

  // ── Raw SQL ────────────────────────────────────────────────────
  ipcMain.handle('argus:sql:query', async (_e, params) => {
    return rawQuery(client, params.sql);
  });

  ipcMain.handle('argus:sql:schema', async () => {
    return getSchema(client);
  });

  // ── Status ─────────────────────────────────────────────────────
  ipcMain.handle('argus:status:ping', async () => {
    return client.ping();
  });

  // ── Signals ────────────────────────────────────────────────────
  ipcMain.handle('argus:signals:breadth', async () => {
    return getMarketBreadth(client);
  });

  ipcMain.handle('argus:signals:hilo-counts', async () => {
    return get52WeekHighLowCounts(client);
  });

  ipcMain.handle('argus:signals:highs', async (_e, params) => {
    return get52WeekHighs(client, params?.limit);
  });

  ipcMain.handle('argus:signals:lows', async (_e, params) => {
    return get52WeekLows(client, params?.limit);
  });

  ipcMain.handle('argus:signals:div-changes', async (_e, params) => {
    return getDividendChanges(client, params?.limit);
  });

  ipcMain.handle('argus:signals:insider-buys', async (_e, params) => {
    return getNotableInsiderBuys(client, params?.limit);
  });

  ipcMain.handle('argus:signals:upcoming-divs', async (_e, params) => {
    return getUpcomingDividends(client, params?.limit);
  });

  // ── SEC ─────────────────────────────────────────────────────────
  ipcMain.handle('argus:sec:insider-trades', async (_e, params) => {
    return getInsiderTrades(client, params.ticker, params.days, params.limit);
  });

  ipcMain.handle('argus:sec:insider-monthly', async (_e, params) => {
    return getInsiderMonthly(client, params.ticker, params.days);
  });

  ipcMain.handle('argus:sec:holders', async (_e, params) => {
    return getInstitutionalHolders(client, params.ticker, params.limit);
  });

  ipcMain.handle('argus:sec:events', async (_e, params) => {
    return getMaterialEvents(client, params.ticker, params.days, params.limit);
  });

  ipcMain.handle('argus:sec:filings', async (_e, params) => {
    return getSecFilings(client, params.ticker, params.days, params.limit);
  });

  ipcMain.handle('argus:sec:dilution', async (_e, params) => {
    return getDilutionSnapshot(client, params.ticker);
  });

  ipcMain.handle('argus:sec:dilution-timeseries', async (_e, params) => {
    return getDilutionTimeSeries(client, params.ticker, params.periods);
  });

  // ── Commodities ──────────────────────────────────────────────────
  ipcMain.handle('argus:commodities:energy-spot', async (_e, params) => {
    return getEnergySpotPrices(client, params);
  });

  ipcMain.handle('argus:commodities:energy-spot-latest', async (_e) => {
    return getEnergySpotLatest(client);
  });

  ipcMain.handle('argus:commodities:ohlcv', async (_e, params) => {
    return getCommodityOHLCV(client, params.ticker, params);
  });

  ipcMain.handle('argus:commodities:ohlcv-multi', async (_e, params) => {
    return getCommodityOHLCVMulti(client, params.tickers, params);
  });

  ipcMain.handle('argus:commodities:latest', async (_e) => {
    return getCommodityLatest(client);
  });

  ipcMain.handle('argus:commodities:returns', async (_e, params) => {
    return getCommodityReturns(client, params.ticker, params);
  });

  ipcMain.handle('argus:commodities:tickers', async (_e) => {
    return getCommodityTickers(client);
  });

  ipcMain.handle('argus:commodities:brent-wti', async (_e, params) => {
    return getBrentWTISpread(client, params);
  });

  ipcMain.handle('argus:commodities:petroleum-weekly', async (_e, params) => {
    return getPetroleumWeekly(client, params);
  });

  ipcMain.handle('argus:commodities:petroleum-stocks-5yr', async (_e) => {
    return getPetroleumStocksVs5Yr(client);
  });

  ipcMain.handle('argus:commodities:opec', async (_e, params) => {
    return getOPECShare(client, params);
  });

  ipcMain.handle('argus:commodities:gulf-dep', async (_e, params) => {
    return getPersianGulfDependency(client, params);
  });

  ipcMain.handle('argus:commodities:ohlcv-interval', async (_e, params) => {
    return getCommodityOHLCVInterval(client, params.ticker, params.interval, params);
  });

  ipcMain.handle('argus:commodities:latest-returns', async (_e) => {
    return getCommodityLatestReturns(client);
  });

  ipcMain.handle('argus:commodities:correlation', async (_e, params) => {
    return getCommodityCorrelationMatrix(client, params?.tickers, params?.days);
  });

  ipcMain.handle('argus:commodities:cross-asset-correlation', async (_e, params) => {
    return getCrossAssetCorrelation(
      client,
      params.commodityTickers,
      params.equityTickers,
      params.days,
    );
  });

  ipcMain.handle('argus:commodities:rolling-correlation', async (_e, params) => {
    return getRollingCorrelation(
      client,
      params.tickerA,
      params.tickerB,
      params.windowDays,
      params.lookbackDays,
    );
  });

  ipcMain.handle('argus:commodities:equity-linkage', async (_e, params) => {
    return getCommodityEquityLinkage(
      client,
      params.commodityTicker,
      params.equityTickers,
      params.lookbackDays,
    );
  });

  ipcMain.handle('argus:commodities:movers', async (_e, params) => {
    return getCommodityMovers(client, params?.limit);
  });

  ipcMain.handle('argus:commodities:volatility', async (_e, params) => {
    return getCommodityVolatility(client, params?.days);
  });

  ipcMain.handle('argus:commodities:spreads', async (_e, params) => {
    return getCommoditySpreads(client, params?.days);
  });

  ipcMain.handle('argus:commodities:seasonality', async (_e, params) => {
    return getCommoditySeasonality(client, params.ticker, params.years);
  });

  ipcMain.handle('argus:commodities:ratios', async (_e, params) => {
    return getCommodityRatios(client, params?.lookbackDays);
  });

  // ── Analyst (v2 Premium) ─────────────────────────────────────────
  ipcMain.handle('argus:analyst:estimates', async (_e, params) => {
    return getAnalystEstimates(client, params.ticker, params);
  });

  ipcMain.handle('argus:analyst:price-target', async (_e, params) => {
    return getPriceTargetConsensus(client, params.ticker);
  });

  ipcMain.handle('argus:analyst:price-target-changes', async (_e, params) => {
    return getPriceTargetChanges(client, params.ticker, params);
  });

  ipcMain.handle('argus:analyst:grades', async (_e, params) => {
    return getAnalystGrades(client, params.ticker, params);
  });

  ipcMain.handle('argus:analyst:grades-consensus', async (_e, params) => {
    return getAnalystGradesConsensus(client, params.ticker);
  });

  // ── Calendar (v2) ────────────────────────────────────────────────
  ipcMain.handle('argus:calendar:earnings', async (_e, params) => {
    return getEarningsCalendar(client, params.ticker, params);
  });

  ipcMain.handle('argus:calendar:earnings-surprises', async (_e, params) => {
    return getEarningsSurprises(client, params.ticker, params);
  });

  ipcMain.handle('argus:calendar:upcoming-earnings', async (_e, params) => {
    return getUpcomingEarnings(client, params?.days, params?.tickers);
  });

  // ── COT (v2) ─────────────────────────────────────────────────────
  ipcMain.handle('argus:cot:reports', async (_e, params) => {
    return getCOTReports(client, params.symbol, params);
  });

  ipcMain.handle('argus:cot:latest', async (_e, params) => {
    return getCOTReportLatest(client, params.symbol);
  });

  ipcMain.handle('argus:cot:symbols', async () => {
    return getCOTSymbols(client);
  });

  ipcMain.handle('argus:cot:by-sector', async (_e, params) => {
    return getCOTReportsBySector(client, params.sector, params);
  });

  ipcMain.handle('argus:cot:net-positioning', async () => {
    return getCOTNetPositioning(client);
  });

  // ── Gov Trading (v2) ─────────────────────────────────────────────
  ipcMain.handle('argus:gov:senate-by-ticker', async (_e, params) => {
    return getSenateTradesByTicker(client, params);
  });

  ipcMain.handle('argus:gov:senate-latest', async (_e, params) => {
    return getLatestSenateTrades(client, params);
  });

  ipcMain.handle('argus:gov:house-by-ticker', async (_e, params) => {
    return getHouseTradesByTicker(client, params);
  });

  ipcMain.handle('argus:gov:house-latest', async (_e, params) => {
    return getLatestHouseTrades(client, params);
  });

  ipcMain.handle('argus:gov:volume', async (_e, params) => {
    return getGovTradingVolume(client, params);
  });

  // ── News (v2) ────────────────────────────────────────────────────
  ipcMain.handle('argus:news:by-ticker', async (_e, params) => {
    return getNewsByTicker(client, params);
  });

  ipcMain.handle('argus:news:latest', async (_e, params) => {
    return getLatestNews(client, params);
  });

  ipcMain.handle('argus:news:count', async (_e, params) => {
    return getNewsCountByTicker(client, params);
  });

  // ── Crypto (v2) ──────────────────────────────────────────────────
  ipcMain.handle('argus:crypto:daily', async (_e, params) => {
    return getCryptoDaily(client, params);
  });

  ipcMain.handle('argus:crypto:daily-multi', async (_e, params) => {
    return getCryptoDailyMulti(client, params.symbols, params.start, params.end);
  });

  ipcMain.handle('argus:crypto:intraday', async (_e, params) => {
    return getCryptoIntraday(client, params);
  });

  ipcMain.handle('argus:crypto:latest', async (_e, params) => {
    return getCryptoLatest(client, params.symbol);
  });

  ipcMain.handle('argus:crypto:symbols', async () => {
    return getCryptoSymbols(client);
  });

  // ── Forex (v2) ───────────────────────────────────────────────────
  ipcMain.handle('argus:forex:daily', async (_e, params) => {
    return getForexDaily(client, params);
  });

  ipcMain.handle('argus:forex:daily-multi', async (_e, params) => {
    return getForexDailyMulti(client, params.symbols, params.start, params.end);
  });

  ipcMain.handle('argus:forex:intraday', async (_e, params) => {
    return getForexIntraday(client, params);
  });

  ipcMain.handle('argus:forex:latest', async (_e, params) => {
    return getForexLatest(client, params.symbol);
  });

  ipcMain.handle('argus:forex:symbols', async () => {
    return getForexSymbols(client);
  });

  // ── Indexes (v2) ─────────────────────────────────────────────────
  ipcMain.handle('argus:indexes:daily', async (_e, params) => {
    return getIndexDaily(client, params);
  });

  ipcMain.handle('argus:indexes:daily-multi', async (_e, params) => {
    return getIndexDailyMulti(client, params.symbols, params.start, params.end);
  });

  ipcMain.handle('argus:indexes:intraday', async (_e, params) => {
    return getIndexIntraday(client, params);
  });

  ipcMain.handle('argus:indexes:latest', async (_e, params) => {
    return getIndexLatest(client, params.symbol);
  });

  ipcMain.handle('argus:indexes:symbols', async () => {
    return getIndexSymbols(client);
  });

  // ── ETF (v2) ─────────────────────────────────────────────────────
  ipcMain.handle('argus:etf:info', async (_e, params) => {
    return getETFInfo(client, params.symbol);
  });

  ipcMain.handle('argus:etf:info-multi', async (_e, params) => {
    return getETFInfoMulti(client, params.symbols);
  });

  ipcMain.handle('argus:etf:search', async (_e, params) => {
    return searchETFs(client, params.query, params.limit);
  });

  ipcMain.handle('argus:etf:holdings', async (_e, params) => {
    return getETFHoldings(client, params.etfSymbol, params.asOfDate);
  });

  ipcMain.handle('argus:etf:sectors', async (_e, params) => {
    return getETFSectorWeightings(client, params.etfSymbol, params.asOfDate);
  });

  ipcMain.handle('argus:etf:countries', async (_e, params) => {
    return getETFCountryWeightings(client, params.etfSymbol, params.asOfDate);
  });

  ipcMain.handle('argus:etf:reverse-lookup', async (_e, params) => {
    return getETFsHoldingAsset(client, params.holdingSymbol, params.limit);
  });

  ipcMain.handle('argus:etf:symbols', async () => {
    return getETFSymbols(client);
  });

  // ── Company extras (v2) ──────────────────────────────────────────
  ipcMain.handle('argus:company:executives', async (_e, params) => {
    return getCompanyExecutives(client, params.ticker, params.year);
  });

  ipcMain.handle('argus:company:peers', async (_e, params) => {
    return getCompanyPeers(client, params.ticker);
  });

  ipcMain.handle('argus:company:share-float', async (_e, params) => {
    return getShareFloat(client, params.ticker, params.limit);
  });

  ipcMain.handle('argus:company:share-float-latest', async (_e, params) => {
    return getLatestShareFloat(client, params.ticker);
  });

  ipcMain.handle('argus:company:market-cap', async (_e, params) => {
    return getMarketCapHistory(client, params.ticker, params.start, params.end);
  });

  ipcMain.handle('argus:company:m-and-a', async (_e, params) => {
    return getMergersAcquisitions(client, params.ticker, params.limit);
  });

  ipcMain.handle('argus:company:m-and-a-search', async (_e, params) => {
    return searchMergersAcquisitions(client, params.query, params.limit);
  });

  ipcMain.handle('argus:company:institutional-13dg', async (_e, params) => {
    return getInstitutionalHolders13DG(client, params.ticker, params.limit);
  });

  ipcMain.handle('argus:company:institutional-by-reporter', async (_e, params) => {
    return getInstitutionalHolderFilings(client, params.reporterName, params.limit);
  });

  // ── Metrics (FMP-computed, v2) ───────────────────────────────────
  ipcMain.handle('argus:metrics:ratios', async (_e, params) => {
    return getFinancialRatios(client, params.symbol, params.period, params.limit);
  });

  ipcMain.handle('argus:metrics:ratios-ttm', async (_e, params) => {
    return getFinancialRatiosTTM(client, params.symbol);
  });

  ipcMain.handle('argus:metrics:key-metrics', async (_e, params) => {
    return getKeyMetrics(client, params.symbol, params.period, params.limit);
  });

  ipcMain.handle('argus:metrics:key-metrics-ttm', async (_e, params) => {
    return getKeyMetricsTTM(client, params.symbol);
  });

  ipcMain.handle('argus:metrics:growth', async (_e, params) => {
    return getGrowthMetrics(client, params.symbol, params.period, params.limit);
  });

  ipcMain.handle('argus:metrics:enterprise-value', async (_e, params) => {
    return getEnterpriseValue(client, params.symbol, params.start, params.end);
  });

  ipcMain.handle('argus:metrics:dcf', async (_e, params) => {
    return getDCFValuation(client, params.symbol, params.flavor);
  });

  ipcMain.handle('argus:metrics:owner-earnings', async (_e, params) => {
    return getOwnerEarnings(client, params.symbol, params.period, params.limit);
  });

  ipcMain.handle('argus:metrics:scores', async (_e, params) => {
    return getFinancialScores(client, params.symbol);
  });

  // ── EIA extras (v2) ──────────────────────────────────────────────
  ipcMain.handle('argus:eia:weekly-latest', async () => {
    return getEIAPetroleumWeeklyLatest(client);
  });

  ipcMain.handle('argus:eia:monthly', async (_e, params) => {
    return getEIAPetroleumMonthly(client, params);
  });

  ipcMain.handle('argus:eia:supply-demand', async (_e, params) => {
    return getPetroleumSupplyDemand(client, params);
  });

  // ── Extras: market / options / macro ─────────────────────────────
  ipcMain.handle('argus:market:sparkline-one', async (_e, params) => {
    return getSparkline(client, params.ticker, params.days);
  });

  ipcMain.handle('argus:options:latest-trade-date', async (_e, params) => {
    return getLatestTradeDate(client, params.underlying);
  });

  ipcMain.handle('argus:macro:yieldcurve-multi', async (_e, params) => {
    return getYieldCurveTimeSeries(client, params.dates);
  });
}
