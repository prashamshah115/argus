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

// ── DATA_CHANNELS — single source of truth ──────────────────────────────────
// All data channels (excludes agent channels). Used by both Electron IPC and
// the web dispatcher. Agent channels live only in preload.ts ALLOWED_CHANNELS.

export const DATA_CHANNELS = [
  // OHLCV
  'argus:ohlcv:get',
  'argus:ohlcv:multi',
  'argus:ohlcv:returns',
  'argus:ohlcv:latest',
  // Financials
  'argus:financials:get',
  'argus:financials:metric',
  // Universe
  'argus:universe:list',
  'argus:universe:search',
  'argus:universe:detail',
  'argus:universe:sectors',
  // Dividends
  'argus:dividends:get',
  'argus:dividends:calendar',
  // Splits
  'argus:splits:get',
  // Macro
  'argus:macro:yields',
  'argus:macro:yieldcurve',
  'argus:macro:inflation',
  'argus:macro:labor',
  'argus:macro:inflexp',
  'argus:macro:yieldcurve-multi',
  // Options
  'argus:options:chain',
  'argus:options:expirations',
  'argus:options:ivsurface',
  'argus:options:ivskew',
  'argus:options:greeks',
  'argus:options:ivhistory',
  'argus:options:oi',
  'argus:options:volume',
  'argus:options:flowsurface',
  'argus:options:latest-trade-date',
  // Market
  'argus:market:movers',
  'argus:market:active',
  'argus:market:sectors',
  'argus:market:sparklines',
  'argus:market:treemap',
  'argus:market:momentum',
  'argus:market:screener',
  'argus:market:correlation',
  'argus:market:rotation',
  'argus:market:sparkline-one',
  // Derivatives
  'argus:deriv:ivhistory',
  'argus:deriv:ivgauge',
  'argus:deriv:pcratio',
  'argus:deriv:gex',
  'argus:deriv:termstructure',
  'argus:deriv:skew',
  'argus:deriv:unusual',
  'argus:deriv:volgtoi',
  'argus:deriv:chain',
  'argus:deriv:hviv',
  'argus:deriv:oiwalls',
  // Raw SQL
  'argus:sql:query',
  'argus:sql:schema',
  // Status
  'argus:status:ping',
  // Signals
  'argus:signals:breadth',
  'argus:signals:hilo-counts',
  'argus:signals:highs',
  'argus:signals:lows',
  'argus:signals:div-changes',
  'argus:signals:insider-buys',
  'argus:signals:upcoming-divs',
  // SEC
  'argus:sec:insider-trades',
  'argus:sec:insider-monthly',
  'argus:sec:holders',
  'argus:sec:events',
  'argus:sec:filings',
  'argus:sec:dilution',
  'argus:sec:dilution-timeseries',
  // Commodities
  'argus:commodities:energy-spot',
  'argus:commodities:energy-spot-latest',
  'argus:commodities:ohlcv',
  'argus:commodities:ohlcv-multi',
  'argus:commodities:latest',
  'argus:commodities:returns',
  'argus:commodities:tickers',
  'argus:commodities:brent-wti',
  'argus:commodities:petroleum-weekly',
  'argus:commodities:petroleum-stocks-5yr',
  'argus:commodities:opec',
  'argus:commodities:gulf-dep',
  'argus:commodities:ohlcv-interval',
  'argus:commodities:latest-returns',
  'argus:commodities:correlation',
  'argus:commodities:cross-asset-correlation',
  'argus:commodities:rolling-correlation',
  'argus:commodities:equity-linkage',
  'argus:commodities:movers',
  'argus:commodities:volatility',
  'argus:commodities:spreads',
  'argus:commodities:seasonality',
  'argus:commodities:ratios',
  // Analyst (v2)
  'argus:analyst:estimates',
  'argus:analyst:price-target',
  'argus:analyst:price-target-changes',
  'argus:analyst:grades',
  'argus:analyst:grades-consensus',
  // Calendar (v2)
  'argus:calendar:earnings',
  'argus:calendar:earnings-surprises',
  'argus:calendar:upcoming-earnings',
  // COT (v2)
  'argus:cot:reports',
  'argus:cot:latest',
  'argus:cot:symbols',
  'argus:cot:by-sector',
  'argus:cot:net-positioning',
  // Gov Trading (v2)
  'argus:gov:senate-by-ticker',
  'argus:gov:senate-latest',
  'argus:gov:house-by-ticker',
  'argus:gov:house-latest',
  'argus:gov:volume',
  // News (v2)
  'argus:news:by-ticker',
  'argus:news:latest',
  'argus:news:count',
  // Crypto (v2)
  'argus:crypto:daily',
  'argus:crypto:daily-multi',
  'argus:crypto:intraday',
  'argus:crypto:latest',
  'argus:crypto:symbols',
  // Forex (v2)
  'argus:forex:daily',
  'argus:forex:daily-multi',
  'argus:forex:intraday',
  'argus:forex:latest',
  'argus:forex:symbols',
  // Indexes (v2)
  'argus:indexes:daily',
  'argus:indexes:daily-multi',
  'argus:indexes:intraday',
  'argus:indexes:latest',
  'argus:indexes:symbols',
  // ETF (v2)
  'argus:etf:info',
  'argus:etf:info-multi',
  'argus:etf:search',
  'argus:etf:holdings',
  'argus:etf:sectors',
  'argus:etf:countries',
  'argus:etf:reverse-lookup',
  'argus:etf:symbols',
  // Company extras (v2)
  'argus:company:executives',
  'argus:company:peers',
  'argus:company:share-float',
  'argus:company:share-float-latest',
  'argus:company:market-cap',
  'argus:company:m-and-a',
  'argus:company:m-and-a-search',
  'argus:company:institutional-13dg',
  'argus:company:institutional-by-reporter',
  // Metrics (v2)
  'argus:metrics:ratios',
  'argus:metrics:ratios-ttm',
  'argus:metrics:key-metrics',
  'argus:metrics:key-metrics-ttm',
  'argus:metrics:growth',
  'argus:metrics:enterprise-value',
  'argus:metrics:dcf',
  'argus:metrics:owner-earnings',
  'argus:metrics:scores',
  // EIA extras (v2)
  'argus:eia:weekly-latest',
  'argus:eia:monthly',
  'argus:eia:supply-demand',
] as const;

export type DataChannel = (typeof DATA_CHANNELS)[number];

// ── buildHandlers — flat handler map ────────────────────────────────────────
// Maps every DataChannel to its SDK call. Shared by Electron IPC and web dispatcher.
// The `satisfies` keyword ensures TS catches any missing channel at compile time.

export function buildHandlers(
  client: DataPlatClient,
): Record<DataChannel, (params: unknown) => Promise<unknown>> {
  return {
    // ── OHLCV ──────────────────────────────────────────────────────
    'argus:ohlcv:get': (p) => getOHLCV(client, p as Parameters<typeof getOHLCV>[1]),
    'argus:ohlcv:multi': (p) => getOHLCVMulti(client, p as Parameters<typeof getOHLCVMulti>[1]),
    'argus:ohlcv:returns': (p) => {
      const { tickers, start, end } = p as { tickers: string[]; start: string; end: string };
      return getReturns(client, tickers, start, end);
    },
    'argus:ohlcv:latest': (p) => {
      const { tickers } = p as { tickers: string[] };
      return getLatestPrices(client, tickers);
    },

    // ── Financials ─────────────────────────────────────────────────
    'argus:financials:get': (p) => getFinancials(client, p as Parameters<typeof getFinancials>[1]),
    'argus:financials:metric': (p) => getMetric(client, p as Parameters<typeof getMetric>[1]),

    // ── Universe ───────────────────────────────────────────────────
    'argus:universe:list': (p) => getUniverse(client, p as Parameters<typeof getUniverse>[1]),
    'argus:universe:search': (p) => {
      const { query, limit } = p as { query: string; limit?: number };
      return searchTickers(client, query, limit);
    },
    'argus:universe:detail': (p) => {
      const { ticker } = p as { ticker: string };
      return getTicker(client, ticker);
    },
    'argus:universe:sectors': () => getSectors(client),

    // ── Dividends ──────────────────────────────────────────────────
    'argus:dividends:get': (p) => {
      const { ticker } = p as { ticker: string };
      return getDividends(client, ticker);
    },
    'argus:dividends:calendar': (p) => {
      const { start, end } = p as { start: string; end: string };
      return getDividendCalendar(client, start, end);
    },

    // ── Splits ─────────────────────────────────────────────────────
    'argus:splits:get': (p) => {
      const { ticker } = p as { ticker: string };
      return getSplits(client, ticker);
    },

    // ── Macro ──────────────────────────────────────────────────────
    'argus:macro:yields': (p) => getTreasuryYields(client, p as Parameters<typeof getTreasuryYields>[1]),
    'argus:macro:yieldcurve': (p) => {
      const { date } = p as { date: string };
      return getYieldCurve(client, date);
    },
    'argus:macro:inflation': (p) => getInflation(client, p as Parameters<typeof getInflation>[1]),
    'argus:macro:labor': (p) => getLaborMarket(client, p as Parameters<typeof getLaborMarket>[1]),
    'argus:macro:inflexp': (p) => getInflationExpectations(client, p as Parameters<typeof getInflationExpectations>[1]),
    'argus:macro:yieldcurve-multi': (p) => {
      const { dates } = p as { dates: string[] };
      return getYieldCurveTimeSeries(client, dates);
    },

    // ── Options ────────────────────────────────────────────────────
    'argus:options:chain': (p) => getOptionChain(client, p as Parameters<typeof getOptionChain>[1]),
    'argus:options:expirations': (p) => {
      const { underlying, snapshotDate } = p as { underlying: string; snapshotDate?: string };
      return getExpirations(client, underlying, snapshotDate);
    },
    'argus:options:ivsurface': (p) => getIVSurface(client, p as Parameters<typeof getIVSurface>[1]),
    'argus:options:ivskew': (p) => getIVSkew(client, p as Parameters<typeof getIVSkew>[1]),
    'argus:options:greeks': (p) => getGreeksSnapshot(client, p as Parameters<typeof getGreeksSnapshot>[1]),
    'argus:options:ivhistory': (p) => {
      const { underlying, strike, expiration, putCall } = p as {
        underlying: string;
        strike: number;
        expiration: string;
        putCall: Parameters<typeof getIVHistory>[4];
      };
      return getIVHistory(client, underlying, strike, expiration, putCall);
    },
    'argus:options:oi': (p) => getOpenInterestProfile(client, p as Parameters<typeof getOpenInterestProfile>[1]),
    'argus:options:volume': (p) => getVolumeProfile(client, p as Parameters<typeof getVolumeProfile>[1]),
    'argus:options:flowsurface': (p) => getFlowSurface(client, p as Parameters<typeof getFlowSurface>[1]),
    'argus:options:latest-trade-date': (p) => {
      const { underlying } = p as { underlying: string };
      return getLatestTradeDate(client, underlying);
    },

    // ── Market ─────────────────────────────────────────────────────
    'argus:market:movers': (p) => {
      const { direction, limit } = p as { direction: Parameters<typeof getTopMovers>[1]; limit?: number };
      return getTopMovers(client, direction, limit);
    },
    'argus:market:active': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return getMostActive(client, params?.limit);
    },
    'argus:market:sectors': (p) => {
      const params = p as { days?: number } | null | undefined;
      return getSectorPerformance(client, params?.days);
    },
    'argus:market:sparklines': (p) => {
      const { tickers, days } = p as { tickers: string[]; days?: number };
      return getSparklines(client, tickers, days);
    },
    'argus:market:treemap': () => getTreemapData(client),
    'argus:market:momentum': (p) => {
      const { ticker, weeks } = p as { ticker: string; weeks?: number };
      return getMomentumVelocity(client, ticker, weeks);
    },
    'argus:market:screener': () => getScreenerData(client),
    'argus:market:correlation': (p) => {
      const { tickers, days } = p as { tickers: string[]; days?: number };
      return getCorrelationMatrix(client, tickers, days);
    },
    'argus:market:rotation': (p) => {
      const { tickers, windows } = p as {
        tickers: string[];
        windows?: Parameters<typeof getRotationData>[2];
      };
      return getRotationData(client, tickers, windows);
    },
    'argus:market:sparkline-one': (p) => {
      const { ticker, days } = p as { ticker: string; days?: number };
      return getSparkline(client, ticker, days);
    },

    // ── Derivatives ────────────────────────────────────────────────
    'argus:deriv:ivhistory': (p) => {
      const { underlying, days } = p as { underlying: string; days?: number };
      return getATMIVHistory(client, underlying, days);
    },
    'argus:deriv:ivgauge': (p) => {
      const { underlying } = p as { underlying: string };
      return getIVGauge(client, underlying);
    },
    'argus:deriv:pcratio': (p) => {
      const { underlying, days } = p as { underlying: string; days?: number };
      return getPutCallRatio(client, underlying, days);
    },
    'argus:deriv:gex': (p) => {
      const { underlying, snapshotDate } = p as { underlying: string; snapshotDate?: string };
      return getGEX(client, underlying, snapshotDate);
    },
    'argus:deriv:termstructure': (p) => {
      const { underlying, snapshotDate } = p as { underlying: string; snapshotDate?: string };
      return getIVTermStructure(client, underlying, snapshotDate);
    },
    'argus:deriv:skew': (p) => {
      const { underlying, days } = p as { underlying: string; days?: number };
      return getSkewHistory(client, underlying, days);
    },
    'argus:deriv:unusual': (p) => {
      const { underlying, minVolRatio, minVolume, limit } = p as {
        underlying: string;
        minVolRatio?: number;
        minVolume?: number;
        limit?: number;
      };
      return getUnusualActivity(client, underlying, minVolRatio, minVolume, limit);
    },
    'argus:deriv:volgtoi': (p) => {
      const { underlying, minVolume, limit } = p as {
        underlying: string;
        minVolume?: number;
        limit?: number;
      };
      return getVolumeGtOI(client, underlying, minVolume, limit);
    },
    'argus:deriv:chain': (p) => {
      const { underlying, expiration } = p as { underlying: string; expiration: string };
      return getChainTable(client, underlying, expiration);
    },
    'argus:deriv:hviv': (p) => {
      const { underlying, days } = p as { underlying: string; days?: number };
      return getHVvsIV(client, underlying, days);
    },
    'argus:deriv:oiwalls': (p) => {
      const { underlying, snapshotDate } = p as { underlying: string; snapshotDate?: string };
      return getOIWalls(client, underlying, snapshotDate);
    },

    // ── Raw SQL ────────────────────────────────────────────────────
    'argus:sql:query': (p) => {
      const { sql } = p as { sql: string };
      return rawQuery(client, sql);
    },
    'argus:sql:schema': () => getSchema(client),

    // ── Status ─────────────────────────────────────────────────────
    'argus:status:ping': () => client.ping(),

    // ── Signals ────────────────────────────────────────────────────
    'argus:signals:breadth': () => getMarketBreadth(client),
    'argus:signals:hilo-counts': () => get52WeekHighLowCounts(client),
    'argus:signals:highs': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return get52WeekHighs(client, params?.limit);
    },
    'argus:signals:lows': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return get52WeekLows(client, params?.limit);
    },
    'argus:signals:div-changes': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return getDividendChanges(client, params?.limit);
    },
    'argus:signals:insider-buys': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return getNotableInsiderBuys(client, params?.limit);
    },
    'argus:signals:upcoming-divs': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return getUpcomingDividends(client, params?.limit);
    },

    // ── SEC ─────────────────────────────────────────────────────────
    'argus:sec:insider-trades': (p) => {
      const { ticker, days, limit } = p as { ticker: string; days?: number; limit?: number };
      return getInsiderTrades(client, ticker, days, limit);
    },
    'argus:sec:insider-monthly': (p) => {
      const { ticker, days } = p as { ticker: string; days?: number };
      return getInsiderMonthly(client, ticker, days);
    },
    'argus:sec:holders': (p) => {
      const { ticker, limit } = p as { ticker: string; limit?: number };
      return getInstitutionalHolders(client, ticker, limit);
    },
    'argus:sec:events': (p) => {
      const { ticker, days, limit } = p as { ticker: string; days?: number; limit?: number };
      return getMaterialEvents(client, ticker, days, limit);
    },
    'argus:sec:filings': (p) => {
      const { ticker, days, limit } = p as { ticker: string; days?: number; limit?: number };
      return getSecFilings(client, ticker, days, limit);
    },
    'argus:sec:dilution': (p) => {
      const { ticker } = p as { ticker: string };
      return getDilutionSnapshot(client, ticker);
    },
    'argus:sec:dilution-timeseries': (p) => {
      const { ticker, periods } = p as {
        ticker: string;
        periods?: Parameters<typeof getDilutionTimeSeries>[2];
      };
      return getDilutionTimeSeries(client, ticker, periods);
    },

    // ── Commodities ──────────────────────────────────────────────────
    'argus:commodities:energy-spot': (p) => getEnergySpotPrices(client, p as Parameters<typeof getEnergySpotPrices>[1]),
    'argus:commodities:energy-spot-latest': () => getEnergySpotLatest(client),
    'argus:commodities:ohlcv': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getCommodityOHLCV>[2];
      return getCommodityOHLCV(client, ticker, rest);
    },
    'argus:commodities:ohlcv-multi': (p) => {
      const { tickers, ...rest } = p as { tickers: string[] } & Parameters<typeof getCommodityOHLCVMulti>[2];
      return getCommodityOHLCVMulti(client, tickers, rest);
    },
    'argus:commodities:latest': () => getCommodityLatest(client),
    'argus:commodities:returns': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getCommodityReturns>[2];
      return getCommodityReturns(client, ticker, rest);
    },
    'argus:commodities:tickers': () => getCommodityTickers(client),
    'argus:commodities:brent-wti': (p) => getBrentWTISpread(client, p as Parameters<typeof getBrentWTISpread>[1]),
    'argus:commodities:petroleum-weekly': (p) => getPetroleumWeekly(client, p as Parameters<typeof getPetroleumWeekly>[1]),
    'argus:commodities:petroleum-stocks-5yr': () => getPetroleumStocksVs5Yr(client),
    'argus:commodities:opec': (p) => getOPECShare(client, p as Parameters<typeof getOPECShare>[1]),
    'argus:commodities:gulf-dep': (p) => getPersianGulfDependency(client, p as Parameters<typeof getPersianGulfDependency>[1]),
    'argus:commodities:ohlcv-interval': (p) => {
      const { ticker, interval, ...rest } = p as {
        ticker: string;
        interval: Parameters<typeof getCommodityOHLCVInterval>[2];
      } & Parameters<typeof getCommodityOHLCVInterval>[3];
      return getCommodityOHLCVInterval(client, ticker, interval, rest);
    },
    'argus:commodities:latest-returns': () => getCommodityLatestReturns(client),
    'argus:commodities:correlation': (p) => {
      const { tickers, days } = p as { tickers?: string[]; days?: number } | Record<string, never>;
      return getCommodityCorrelationMatrix(client, tickers, days);
    },
    'argus:commodities:cross-asset-correlation': (p) => {
      const { commodityTickers, equityTickers, days } = p as {
        commodityTickers: string[];
        equityTickers: string[];
        days?: number;
      };
      return getCrossAssetCorrelation(client, commodityTickers, equityTickers, days);
    },
    'argus:commodities:rolling-correlation': (p) => {
      const { tickerA, tickerB, windowDays, lookbackDays } = p as {
        tickerA: string;
        tickerB: string;
        windowDays?: number;
        lookbackDays?: number;
      };
      return getRollingCorrelation(client, tickerA, tickerB, windowDays, lookbackDays);
    },
    'argus:commodities:equity-linkage': (p) => {
      const { commodityTicker, equityTickers, lookbackDays } = p as {
        commodityTicker: string;
        equityTickers: string[];
        lookbackDays?: number;
      };
      return getCommodityEquityLinkage(client, commodityTicker, equityTickers, lookbackDays);
    },
    'argus:commodities:movers': (p) => {
      const params = p as { limit?: number } | null | undefined;
      return getCommodityMovers(client, params?.limit);
    },
    'argus:commodities:volatility': (p) => {
      const params = p as { days?: number } | null | undefined;
      return getCommodityVolatility(client, params?.days);
    },
    'argus:commodities:spreads': (p) => {
      const params = p as { days?: number } | null | undefined;
      return getCommoditySpreads(client, params?.days);
    },
    'argus:commodities:seasonality': (p) => {
      const { ticker, years } = p as { ticker: string; years?: number };
      return getCommoditySeasonality(client, ticker, years);
    },
    'argus:commodities:ratios': (p) => {
      const params = p as { lookbackDays?: number } | null | undefined;
      return getCommodityRatios(client, params?.lookbackDays);
    },

    // ── Analyst (v2) ─────────────────────────────────────────────────
    'argus:analyst:estimates': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getAnalystEstimates>[2];
      return getAnalystEstimates(client, ticker, rest);
    },
    'argus:analyst:price-target': (p) => {
      const { ticker } = p as { ticker: string };
      return getPriceTargetConsensus(client, ticker);
    },
    'argus:analyst:price-target-changes': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getPriceTargetChanges>[2];
      return getPriceTargetChanges(client, ticker, rest);
    },
    'argus:analyst:grades': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getAnalystGrades>[2];
      return getAnalystGrades(client, ticker, rest);
    },
    'argus:analyst:grades-consensus': (p) => {
      const { ticker } = p as { ticker: string };
      return getAnalystGradesConsensus(client, ticker);
    },

    // ── Calendar (v2) ────────────────────────────────────────────────
    'argus:calendar:earnings': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getEarningsCalendar>[2];
      return getEarningsCalendar(client, ticker, rest);
    },
    'argus:calendar:earnings-surprises': (p) => {
      const { ticker, ...rest } = p as { ticker: string } & Parameters<typeof getEarningsSurprises>[2];
      return getEarningsSurprises(client, ticker, rest);
    },
    'argus:calendar:upcoming-earnings': (p) => {
      const { days, tickers } = p as { days?: number; tickers?: string[] } | Record<string, never>;
      return getUpcomingEarnings(client, days, tickers);
    },

    // ── COT (v2) ─────────────────────────────────────────────────────
    'argus:cot:reports': (p) => {
      const { symbol, ...rest } = p as { symbol: string } & Parameters<typeof getCOTReports>[2];
      return getCOTReports(client, symbol, rest);
    },
    'argus:cot:latest': (p) => {
      const { symbol } = p as { symbol: string };
      return getCOTReportLatest(client, symbol);
    },
    'argus:cot:symbols': () => getCOTSymbols(client),
    'argus:cot:by-sector': (p) => {
      const { sector, ...rest } = p as { sector: string } & Parameters<typeof getCOTReportsBySector>[2];
      return getCOTReportsBySector(client, sector, rest);
    },
    'argus:cot:net-positioning': () => getCOTNetPositioning(client),

    // ── Gov Trading (v2) ─────────────────────────────────────────────
    'argus:gov:senate-by-ticker': (p) => getSenateTradesByTicker(client, p as Parameters<typeof getSenateTradesByTicker>[1]),
    'argus:gov:senate-latest': (p) => getLatestSenateTrades(client, p as Parameters<typeof getLatestSenateTrades>[1]),
    'argus:gov:house-by-ticker': (p) => getHouseTradesByTicker(client, p as Parameters<typeof getHouseTradesByTicker>[1]),
    'argus:gov:house-latest': (p) => getLatestHouseTrades(client, p as Parameters<typeof getLatestHouseTrades>[1]),
    'argus:gov:volume': (p) => getGovTradingVolume(client, p as Parameters<typeof getGovTradingVolume>[1]),

    // ── News (v2) ────────────────────────────────────────────────────
    'argus:news:by-ticker': (p) => getNewsByTicker(client, p as Parameters<typeof getNewsByTicker>[1]),
    'argus:news:latest': (p) => getLatestNews(client, p as Parameters<typeof getLatestNews>[1]),
    'argus:news:count': (p) => getNewsCountByTicker(client, p as Parameters<typeof getNewsCountByTicker>[1]),

    // ── Crypto (v2) ──────────────────────────────────────────────────
    'argus:crypto:daily': (p) => getCryptoDaily(client, p as Parameters<typeof getCryptoDaily>[1]),
    'argus:crypto:daily-multi': (p) => {
      const { symbols, start, end } = p as { symbols: string[]; start?: string; end?: string };
      return getCryptoDailyMulti(client, symbols, start, end);
    },
    'argus:crypto:intraday': (p) => getCryptoIntraday(client, p as Parameters<typeof getCryptoIntraday>[1]),
    'argus:crypto:latest': (p) => {
      const { symbol } = p as { symbol: string };
      return getCryptoLatest(client, symbol);
    },
    'argus:crypto:symbols': () => getCryptoSymbols(client),

    // ── Forex (v2) ───────────────────────────────────────────────────
    'argus:forex:daily': (p) => getForexDaily(client, p as Parameters<typeof getForexDaily>[1]),
    'argus:forex:daily-multi': (p) => {
      const { symbols, start, end } = p as { symbols: string[]; start?: string; end?: string };
      return getForexDailyMulti(client, symbols, start, end);
    },
    'argus:forex:intraday': (p) => getForexIntraday(client, p as Parameters<typeof getForexIntraday>[1]),
    'argus:forex:latest': (p) => {
      const { symbol } = p as { symbol: string };
      return getForexLatest(client, symbol);
    },
    'argus:forex:symbols': () => getForexSymbols(client),

    // ── Indexes (v2) ─────────────────────────────────────────────────
    'argus:indexes:daily': (p) => getIndexDaily(client, p as Parameters<typeof getIndexDaily>[1]),
    'argus:indexes:daily-multi': (p) => {
      const { symbols, start, end } = p as { symbols: string[]; start?: string; end?: string };
      return getIndexDailyMulti(client, symbols, start, end);
    },
    'argus:indexes:intraday': (p) => getIndexIntraday(client, p as Parameters<typeof getIndexIntraday>[1]),
    'argus:indexes:latest': (p) => {
      const { symbol } = p as { symbol: string };
      return getIndexLatest(client, symbol);
    },
    'argus:indexes:symbols': () => getIndexSymbols(client),

    // ── ETF (v2) ─────────────────────────────────────────────────────
    'argus:etf:info': (p) => {
      const { symbol } = p as { symbol: string };
      return getETFInfo(client, symbol);
    },
    'argus:etf:info-multi': (p) => {
      const { symbols } = p as { symbols: string[] };
      return getETFInfoMulti(client, symbols);
    },
    'argus:etf:search': (p) => {
      const { query, limit } = p as { query: string; limit?: number };
      return searchETFs(client, query, limit);
    },
    'argus:etf:holdings': (p) => {
      const { etfSymbol, asOfDate } = p as { etfSymbol: string; asOfDate?: string };
      return getETFHoldings(client, etfSymbol, asOfDate);
    },
    'argus:etf:sectors': (p) => {
      const { etfSymbol, asOfDate } = p as { etfSymbol: string; asOfDate?: string };
      return getETFSectorWeightings(client, etfSymbol, asOfDate);
    },
    'argus:etf:countries': (p) => {
      const { etfSymbol, asOfDate } = p as { etfSymbol: string; asOfDate?: string };
      return getETFCountryWeightings(client, etfSymbol, asOfDate);
    },
    'argus:etf:reverse-lookup': (p) => {
      const { holdingSymbol, limit } = p as { holdingSymbol: string; limit?: number };
      return getETFsHoldingAsset(client, holdingSymbol, limit);
    },
    'argus:etf:symbols': () => getETFSymbols(client),

    // ── Company extras (v2) ──────────────────────────────────────────
    'argus:company:executives': (p) => {
      const { ticker, year } = p as { ticker: string; year?: number };
      return getCompanyExecutives(client, ticker, year);
    },
    'argus:company:peers': (p) => {
      const { ticker } = p as { ticker: string };
      return getCompanyPeers(client, ticker);
    },
    'argus:company:share-float': (p) => {
      const { ticker, limit } = p as { ticker: string; limit?: number };
      return getShareFloat(client, ticker, limit);
    },
    'argus:company:share-float-latest': (p) => {
      const { ticker } = p as { ticker: string };
      return getLatestShareFloat(client, ticker);
    },
    'argus:company:market-cap': (p) => {
      const { ticker, start, end } = p as { ticker: string; start?: string; end?: string };
      return getMarketCapHistory(client, ticker, start, end);
    },
    'argus:company:m-and-a': (p) => {
      const { ticker, limit } = p as { ticker: string; limit?: number };
      return getMergersAcquisitions(client, ticker, limit);
    },
    'argus:company:m-and-a-search': (p) => {
      const { query, limit } = p as { query: string; limit?: number };
      return searchMergersAcquisitions(client, query, limit);
    },
    'argus:company:institutional-13dg': (p) => {
      const { ticker, limit } = p as { ticker: string; limit?: number };
      return getInstitutionalHolders13DG(client, ticker, limit);
    },
    'argus:company:institutional-by-reporter': (p) => {
      const { reporterName, limit } = p as { reporterName: string; limit?: number };
      return getInstitutionalHolderFilings(client, reporterName, limit);
    },

    // ── Metrics (v2) ─────────────────────────────────────────────────
    'argus:metrics:ratios': (p) => {
      const { symbol, period, limit } = p as {
        symbol: string;
        period?: Parameters<typeof getFinancialRatios>[2];
        limit?: number;
      };
      return getFinancialRatios(client, symbol, period, limit);
    },
    'argus:metrics:ratios-ttm': (p) => {
      const { symbol } = p as { symbol: string };
      return getFinancialRatiosTTM(client, symbol);
    },
    'argus:metrics:key-metrics': (p) => {
      const { symbol, period, limit } = p as {
        symbol: string;
        period?: Parameters<typeof getKeyMetrics>[2];
        limit?: number;
      };
      return getKeyMetrics(client, symbol, period, limit);
    },
    'argus:metrics:key-metrics-ttm': (p) => {
      const { symbol } = p as { symbol: string };
      return getKeyMetricsTTM(client, symbol);
    },
    'argus:metrics:growth': (p) => {
      const { symbol, period, limit } = p as {
        symbol: string;
        period?: Parameters<typeof getGrowthMetrics>[2];
        limit?: number;
      };
      return getGrowthMetrics(client, symbol, period, limit);
    },
    'argus:metrics:enterprise-value': (p) => {
      const { symbol, start, end } = p as { symbol: string; start?: string; end?: string };
      return getEnterpriseValue(client, symbol, start, end);
    },
    'argus:metrics:dcf': (p) => {
      const { symbol, flavor } = p as {
        symbol: string;
        flavor?: Parameters<typeof getDCFValuation>[2];
      };
      return getDCFValuation(client, symbol, flavor);
    },
    'argus:metrics:owner-earnings': (p) => {
      const { symbol, period, limit } = p as {
        symbol: string;
        period?: Parameters<typeof getOwnerEarnings>[2];
        limit?: number;
      };
      return getOwnerEarnings(client, symbol, period, limit);
    },
    'argus:metrics:scores': (p) => {
      const { symbol } = p as { symbol: string };
      return getFinancialScores(client, symbol);
    },

    // ── EIA extras (v2) ──────────────────────────────────────────────
    'argus:eia:weekly-latest': () => getEIAPetroleumWeeklyLatest(client),
    'argus:eia:monthly': (p) => getEIAPetroleumMonthly(client, p as Parameters<typeof getEIAPetroleumMonthly>[1]),
    'argus:eia:supply-demand': (p) => getPetroleumSupplyDemand(client, p as Parameters<typeof getPetroleumSupplyDemand>[1]),
  } satisfies Record<DataChannel, (p: unknown) => Promise<unknown>>;
}

// ── registerIpcHandlers — thin Electron wire-up ──────────────────────────────
// Registers all data channel IPC handlers using the flat handler map.
// Agent channels are handled separately in electron/main.ts.

export function registerIpcHandlers(ipcMain: IpcMain, client: DataPlatClient): void {
  const handlers = buildHandlers(client);
  for (const channel of DATA_CHANNELS) {
    ipcMain.handle(channel, (_e, params: unknown) => handlers[channel](params));
  }
}
