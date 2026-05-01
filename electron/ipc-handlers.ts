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
}
