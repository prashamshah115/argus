/**
 * Typed SDK bridge for the renderer process.
 * Calls window.argus.invoke() under the hood — credentials stay in main process.
 */
import type {
  OHLCVBar,
  OHLCVParams,
  OHLCVMultiParams,
  ReturnData,
  LatestPrice,
  Financial,
  FinancialsParams,
  MetricParams,
  MetricDataPoint,
  UniverseEntry,
  UniverseFilters,
  SectorSummary,
  Dividend,
  StockSplit,
  TreasuryYield,
  YieldCurvePoint,
  InflationData,
  LaborMarketData,
  InflationExpectation,
  DateRangeParams,
  OptionChain,
  OptionChainParams,
  OptionSurfaceParams,
  IVSurfacePoint,
  FlowSurfaceParams,
  FlowSurfaceResult,
  GreeksSnapshot,
  OIProfilePoint,
  VolumeProfilePoint,
  PutCall,
  QueryResult,
  SchemaColumn,
  EnergySpotPrice,
  EnergySpotLatest,
  CommodityOHLCV,
  CommodityLatest,
  CommodityReturn,
  BrentWTISpread,
  PetroleumWeekly,
  PetroleumStocksVs5Yr,
  OPECShare,
  PersianGulfDependency,
  CommodityOHLCVInterval,
  CommodityOHLCVBar,
  CommodityLatestReturn,
  CommodityCorrelationPair,
  RollingCorrelationPoint,
  CommodityEquityLinkagePoint,
  CommodityMover,
  CommodityVolatility,
  CommoditySpread,
  SeasonalityPoint,
  CommodityRatio,
} from '@dataplat/sdk';

const TARGET = (import.meta.env.VITE_TARGET as 'electron' | 'web' | undefined) ?? 'web';

async function invoke<T>(channel: string, data?: unknown): Promise<T> {
  if (TARGET === 'electron') {
    return window.argus.invoke(channel, data) as Promise<T>;
  }
  const res = await fetch('/api/invoke', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ channel, params: data ?? null }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`POST /api/invoke ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ── OHLCV ──────────────────────────────────────────────────────────

export async function getOHLCV(params: OHLCVParams): Promise<OHLCVBar[]> {
  return invoke('argus:ohlcv:get', params);
}

export async function getOHLCVMulti(params: OHLCVMultiParams): Promise<OHLCVBar[]> {
  return invoke('argus:ohlcv:multi', params);
}

export async function getReturns(
  tickers: string[],
  start: string,
  end: string,
): Promise<ReturnData[]> {
  return invoke('argus:ohlcv:returns', { tickers, start, end });
}

export async function getLatestPrices(tickers: string[]): Promise<LatestPrice[]> {
  return invoke('argus:ohlcv:latest', { tickers });
}

// ── Financials ─────────────────────────────────────────────────────

export async function getFinancials(params: FinancialsParams): Promise<Financial[]> {
  return invoke('argus:financials:get', params);
}

export async function getMetric(params: MetricParams): Promise<MetricDataPoint[]> {
  return invoke('argus:financials:metric', params);
}

// ── Universe ───────────────────────────────────────────────────────

export async function getUniverse(filters?: UniverseFilters): Promise<UniverseEntry[]> {
  return invoke('argus:universe:list', filters);
}

export async function searchTickers(query: string, limit?: number): Promise<UniverseEntry[]> {
  return invoke('argus:universe:search', { query, limit });
}

export async function getTicker(ticker: string): Promise<UniverseEntry | null> {
  return invoke('argus:universe:detail', { ticker });
}

export async function getSectors(): Promise<SectorSummary[]> {
  return invoke('argus:universe:sectors');
}

// ── Dividends ──────────────────────────────────────────────────────

export async function getDividends(ticker: string): Promise<Dividend[]> {
  return invoke('argus:dividends:get', { ticker });
}

export async function getDividendCalendar(start: string, end: string): Promise<Dividend[]> {
  return invoke('argus:dividends:calendar', { start, end });
}

// ── Splits ─────────────────────────────────────────────────────────

export async function getSplits(ticker: string): Promise<StockSplit[]> {
  return invoke('argus:splits:get', { ticker });
}

// ── Macro ──────────────────────────────────────────────────────────

export async function getTreasuryYields(params?: DateRangeParams): Promise<TreasuryYield[]> {
  return invoke('argus:macro:yields', params);
}

export async function getYieldCurve(date: string): Promise<YieldCurvePoint[]> {
  return invoke('argus:macro:yieldcurve', { date });
}

export async function getInflation(params?: DateRangeParams): Promise<InflationData[]> {
  return invoke('argus:macro:inflation', params);
}

export async function getLaborMarket(params?: DateRangeParams): Promise<LaborMarketData[]> {
  return invoke('argus:macro:labor', params);
}

export async function getInflationExpectations(
  params?: DateRangeParams,
): Promise<InflationExpectation[]> {
  return invoke('argus:macro:inflexp', params);
}

// ── Options ────────────────────────────────────────────────────────

export async function getOptionChain(params: OptionChainParams): Promise<OptionChain> {
  return invoke('argus:options:chain', params);
}

export async function getExpirations(
  underlying: string,
  snapshotDate?: string,
): Promise<string[]> {
  return invoke('argus:options:expirations', { underlying, snapshotDate });
}

export async function getIVSurface(params: OptionSurfaceParams): Promise<IVSurfacePoint[]> {
  return invoke('argus:options:ivsurface', params);
}

export async function getFlowSurface(params: FlowSurfaceParams): Promise<FlowSurfaceResult> {
  return invoke('argus:options:flowsurface', params);
}

export async function getIVSkew(params: OptionChainParams): Promise<IVSurfacePoint[]> {
  return invoke('argus:options:ivskew', params);
}

export async function getGreeksSnapshot(params: OptionChainParams): Promise<GreeksSnapshot[]> {
  return invoke('argus:options:greeks', params);
}

export async function getIVHistory(
  underlying: string,
  strike: number,
  expiration: string,
  putCall: PutCall,
): Promise<{ date: string; impliedVol: number }[]> {
  return invoke('argus:options:ivhistory', { underlying, strike, expiration, putCall });
}

export async function getOpenInterestProfile(
  params: OptionChainParams,
): Promise<OIProfilePoint[]> {
  return invoke('argus:options:oi', params);
}

export async function getVolumeProfile(
  params: OptionChainParams,
): Promise<VolumeProfilePoint[]> {
  return invoke('argus:options:volume', params);
}

// ── Raw SQL ────────────────────────────────────────────────────────

export async function rawQuery<T = Record<string, unknown>>(
  sql: string,
): Promise<QueryResult<T>> {
  return invoke('argus:sql:query', { sql });
}

export async function getSchema(): Promise<SchemaColumn[]> {
  return invoke('argus:sql:schema');
}

// ── Market ─────────────────────────────────────────────────────────

import type {
  Mover, SectorPerformance, MiniBar, TreemapTicker, MomentumBar, ScreenerRow, CorrelationPair,
  RotationReturn,
  ATMIVPoint, IVGauge, PutCallRatioPoint, GEXPoint,
  TermStructurePoint, SkewPoint, OIWallPoint,
  UnusualContract, ChainRow,
} from '@dataplat/sdk';

export async function getTopMovers(
  direction: 'gainers' | 'losers',
  limit?: number,
): Promise<Mover[]> {
  return invoke('argus:market:movers', { direction, limit });
}

export async function getMostActive(limit?: number): Promise<Mover[]> {
  return invoke('argus:market:active', { limit });
}

export async function getSectorPerformance(days?: number): Promise<SectorPerformance[]> {
  return invoke('argus:market:sectors', { days });
}

export async function getSparklines(
  tickers: string[],
  days?: number,
): Promise<Record<string, MiniBar[]>> {
  return invoke('argus:market:sparklines', { tickers, days });
}

export async function getTreemapData(): Promise<TreemapTicker[]> {
  return invoke('argus:market:treemap');
}

export async function getMomentumVelocity(
  ticker: string,
  weeks?: number,
): Promise<MomentumBar[]> {
  return invoke('argus:market:momentum', { ticker, weeks });
}

export async function getScreenerData(): Promise<ScreenerRow[]> {
  return invoke('argus:market:screener');
}

export async function getCorrelationMatrix(
  tickers: string[], days?: number,
): Promise<CorrelationPair[]> {
  return invoke('argus:market:correlation', { tickers, days });
}

export async function getRotationData(
  tickers: string[],
  windows?: { label: string; days: number }[],
): Promise<RotationReturn[]> {
  return invoke('argus:market:rotation', { tickers, windows });
}

// ── Derivatives ────────────────────────────────────────────────────

export async function getATMIVHistory(underlying: string, days?: number): Promise<ATMIVPoint[]> {
  return invoke('argus:deriv:ivhistory', { underlying, days });
}

export async function getIVGauge(underlying: string): Promise<IVGauge | null> {
  return invoke('argus:deriv:ivgauge', { underlying });
}

export async function getPutCallRatio(underlying: string, days?: number): Promise<PutCallRatioPoint[]> {
  return invoke('argus:deriv:pcratio', { underlying, days });
}

export async function getGEX(underlying: string, snapshotDate?: string): Promise<GEXPoint[]> {
  return invoke('argus:deriv:gex', { underlying, snapshotDate });
}

export async function getIVTermStructure(underlying: string, snapshotDate?: string): Promise<TermStructurePoint[]> {
  return invoke('argus:deriv:termstructure', { underlying, snapshotDate });
}

export async function getSkewHistory(underlying: string, days?: number): Promise<SkewPoint[]> {
  return invoke('argus:deriv:skew', { underlying, days });
}

export async function getHVvsIV(
  underlying: string, days?: number,
): Promise<import('@dataplat/sdk').HVvsIVPoint[]> {
  return invoke('argus:deriv:hviv', { underlying, days });
}

export async function getOIWalls(underlying: string, snapshotDate?: string): Promise<OIWallPoint[]> {
  return invoke('argus:deriv:oiwalls', { underlying, snapshotDate });
}

export async function getUnusualActivity(
  underlying: string, minVolRatio?: number, minVolume?: number, limit?: number,
): Promise<UnusualContract[]> {
  return invoke('argus:deriv:unusual', { underlying, minVolRatio, minVolume, limit });
}

export async function getVolumeGtOI(
  underlying: string, minVolume?: number, limit?: number,
): Promise<UnusualContract[]> {
  return invoke('argus:deriv:volgtoi', { underlying, minVolume, limit });
}

export async function getChainTable(
  underlying: string, expiration: string,
): Promise<ChainRow[]> {
  return invoke('argus:deriv:chain', { underlying, expiration });
}

// ── Signals ────────────────────────────────────────────────────────

import type {
  MarketBreadth,
  HighLowCounts,
  HighLowTicker,
  DividendChange as SDKDividendChange,
  NotableInsiderBuy,
  UpcomingDividend,
  InsiderTrade,
  InsiderMonthly,
  MaterialEvent,
  SecFiling,
  DilutionSnapshot,
  DilutionTimeSeriesPoint,
} from '@dataplat/sdk';

// `getInsitutionalHolders` returns the v1-compat shape from `v_institutional_latest`
// (one row per holder × ticker, latest filing). The v2 row-level 13D/13G shape is
// exposed as `InstitutionalHolder13DG` via `getInstitutionalHolders13DG`.
export interface InstitutionalHolder {
  name: string;
  sharesHeld: number;
  classPct: number | null;
  filedDate: string;
  formType: string;
  filingUrl: string;
}

export type { MarketBreadth, HighLowCounts, HighLowTicker, NotableInsiderBuy, UpcomingDividend };
export type { InsiderTrade, InsiderMonthly, MaterialEvent, SecFiling, DilutionSnapshot, DilutionTimeSeriesPoint };
export type { SDKDividendChange };

export async function getMarketBreadth(): Promise<MarketBreadth> {
  return invoke('argus:signals:breadth');
}

export async function get52WeekHighLowCounts(): Promise<HighLowCounts> {
  return invoke('argus:signals:hilo-counts');
}

export async function get52WeekHighs(limit?: number): Promise<HighLowTicker[]> {
  return invoke('argus:signals:highs', { limit });
}

export async function get52WeekLows(limit?: number): Promise<HighLowTicker[]> {
  return invoke('argus:signals:lows', { limit });
}

export async function getDividendChanges(limit?: number): Promise<SDKDividendChange[]> {
  return invoke('argus:signals:div-changes', { limit });
}

export async function getNotableInsiderBuys(limit?: number): Promise<NotableInsiderBuy[]> {
  return invoke('argus:signals:insider-buys', { limit });
}

export async function getUpcomingDividends(limit?: number): Promise<UpcomingDividend[]> {
  return invoke('argus:signals:upcoming-divs', { limit });
}

// ── SEC ────────────────────────────────────────────────────────────

export async function getInsiderTrades(ticker: string, days?: number, limit?: number): Promise<InsiderTrade[]> {
  return invoke('argus:sec:insider-trades', { ticker, days, limit });
}

export async function getInsiderMonthly(ticker: string, days?: number): Promise<InsiderMonthly[]> {
  return invoke('argus:sec:insider-monthly', { ticker, days });
}

export async function getInstitutionalHolders(ticker: string, limit?: number): Promise<InstitutionalHolder[]> {
  return invoke('argus:sec:holders', { ticker, limit });
}

export async function getMaterialEvents(ticker: string, days?: number, limit?: number): Promise<MaterialEvent[]> {
  return invoke('argus:sec:events', { ticker, days, limit });
}

export async function getSecFilings(ticker: string, days?: number, limit?: number): Promise<SecFiling[]> {
  return invoke('argus:sec:filings', { ticker, days, limit });
}

export async function getDilutionSnapshot(ticker: string): Promise<DilutionSnapshot | null> {
  return invoke('argus:sec:dilution', { ticker });
}

export async function getDilutionTimeSeries(
  ticker: string, periods?: 'annual' | 'quarterly',
): Promise<DilutionTimeSeriesPoint[]> {
  return invoke('argus:sec:dilution-timeseries', { ticker, periods });
}

// ── Commodities ────────────────────────────────────────────────────

export async function getEnergySpotPrices(params?: DateRangeParams): Promise<EnergySpotPrice[]> {
  return invoke('argus:commodities:energy-spot', params);
}

export async function getEnergySpotLatest(): Promise<EnergySpotLatest | null> {
  return invoke('argus:commodities:energy-spot-latest');
}

export async function getCommodityOHLCV(
  ticker: string,
  params?: DateRangeParams,
): Promise<CommodityOHLCV[]> {
  return invoke('argus:commodities:ohlcv', { ticker, ...params });
}

export async function getCommodityOHLCVMulti(
  tickers: string[],
  params?: DateRangeParams,
): Promise<CommodityOHLCV[]> {
  return invoke('argus:commodities:ohlcv-multi', { tickers, ...params });
}

export async function getCommodityLatest(): Promise<CommodityLatest[]> {
  return invoke('argus:commodities:latest');
}

export async function getCommodityReturns(
  ticker: string,
  params?: DateRangeParams,
): Promise<CommodityReturn[]> {
  return invoke('argus:commodities:returns', { ticker, ...params });
}

export async function getCommodityTickers(): Promise<string[]> {
  return invoke('argus:commodities:tickers');
}

export async function getBrentWTISpread(params?: DateRangeParams): Promise<BrentWTISpread[]> {
  return invoke('argus:commodities:brent-wti', params);
}

export async function getPetroleumWeekly(params?: DateRangeParams): Promise<PetroleumWeekly[]> {
  return invoke('argus:commodities:petroleum-weekly', params);
}

export async function getPetroleumStocksVs5Yr(): Promise<PetroleumStocksVs5Yr[]> {
  return invoke('argus:commodities:petroleum-stocks-5yr');
}

export async function getOPECShare(params?: DateRangeParams): Promise<OPECShare[]> {
  return invoke('argus:commodities:opec', params);
}

export async function getPersianGulfDependency(params?: DateRangeParams): Promise<PersianGulfDependency[]> {
  return invoke('argus:commodities:gulf-dep', params);
}

export async function getCommodityOHLCVInterval(
  ticker: string,
  interval: CommodityOHLCVInterval,
  params?: DateRangeParams,
): Promise<CommodityOHLCVBar[]> {
  return invoke('argus:commodities:ohlcv-interval', { ticker, interval, ...params });
}

export async function getCommodityLatestReturns(): Promise<CommodityLatestReturn[]> {
  return invoke('argus:commodities:latest-returns');
}

export async function getCommodityCorrelationMatrix(
  tickers?: string[],
  days?: number,
): Promise<CommodityCorrelationPair[]> {
  return invoke('argus:commodities:correlation', { tickers, days });
}

export async function getCrossAssetCorrelation(
  commodityTickers: string[],
  equityTickers: string[],
  days = 180,
): Promise<CommodityCorrelationPair[]> {
  return invoke('argus:commodities:cross-asset-correlation', {
    commodityTickers,
    equityTickers,
    days,
  });
}

export async function getRollingCorrelation(
  tickerA: string,
  tickerB: string,
  windowDays = 30,
  lookbackDays = 730,
): Promise<RollingCorrelationPoint[]> {
  return invoke('argus:commodities:rolling-correlation', {
    tickerA,
    tickerB,
    windowDays,
    lookbackDays,
  });
}

export async function getCommodityEquityLinkage(
  commodityTicker: string,
  equityTickers: string[],
  lookbackDays = 365,
): Promise<CommodityEquityLinkagePoint[]> {
  return invoke('argus:commodities:equity-linkage', {
    commodityTicker,
    equityTickers,
    lookbackDays,
  });
}

export async function getCommodityMovers(
  limit?: number,
): Promise<{ gainers: CommodityMover[]; losers: CommodityMover[] }> {
  return invoke('argus:commodities:movers', { limit });
}

export async function getCommodityVolatility(
  days?: number,
): Promise<CommodityVolatility[]> {
  return invoke('argus:commodities:volatility', { days });
}

export async function getCommoditySpreads(
  days?: number,
): Promise<CommoditySpread[]> {
  return invoke('argus:commodities:spreads', { days });
}

export async function getCommoditySeasonality(
  ticker: string,
  years?: number,
): Promise<SeasonalityPoint[]> {
  return invoke('argus:commodities:seasonality', { ticker, years });
}

export async function getCommodityRatios(
  lookbackDays?: number,
): Promise<CommodityRatio[]> {
  return invoke('argus:commodities:ratios', { lookbackDays });
}

// ── Analyst (v2 Premium) ───────────────────────────────────────────

import type {
  AnalystEstimate,
  AnalystEstimatePeriod,
  PriceTargetConsensus,
  PriceTargetChange,
  AnalystGrade,
  AnalystGradesConsensus,
} from '@dataplat/sdk';

export type {
  AnalystEstimate, AnalystEstimatePeriod, PriceTargetConsensus, PriceTargetChange,
  AnalystGrade, AnalystGradesConsensus,
};

export async function getAnalystEstimates(
  ticker: string,
  params?: { period?: AnalystEstimatePeriod; start?: string; end?: string },
): Promise<AnalystEstimate[]> {
  return invoke('argus:analyst:estimates', { ticker, ...params });
}

export async function getPriceTargetConsensus(
  ticker: string,
): Promise<PriceTargetConsensus | null> {
  return invoke('argus:analyst:price-target', { ticker });
}

export async function getPriceTargetChanges(
  ticker: string,
  params?: DateRangeParams & { limit?: number },
): Promise<PriceTargetChange[]> {
  return invoke('argus:analyst:price-target-changes', { ticker, ...params });
}

export async function getAnalystGrades(
  ticker: string,
  params?: DateRangeParams & { limit?: number },
): Promise<AnalystGrade[]> {
  return invoke('argus:analyst:grades', { ticker, ...params });
}

export async function getAnalystGradesConsensus(
  ticker: string,
): Promise<AnalystGradesConsensus | null> {
  return invoke('argus:analyst:grades-consensus', { ticker });
}

// ── Calendar (v2) ──────────────────────────────────────────────────

export interface EarningsCalendarEntry {
  ticker: string;
  reportDate: string;
  epsActual: number | null;
  epsEstimated: number | null;
  revenueActual: number | null;
  revenueEstimated: number | null;
  lastUpdated: string;
}

export interface EarningsSurprise {
  ticker: string;
  reportDate: string;
  epsActual: number | null;
  epsEstimated: number | null;
  epsSurprise: number | null;
  epsSurprisePct: number | null;
  revenueActual: number | null;
  revenueEstimated: number | null;
  revenueSurprise: number | null;
  revenueSurprisePct: number | null;
}

export interface UpcomingEarnings {
  ticker: string;
  reportDate: string;
  epsEstimated: number | null;
  revenueEstimated: number | null;
  daysUntil: number;
}

export async function getEarningsCalendar(
  ticker: string,
  params?: DateRangeParams,
): Promise<EarningsCalendarEntry[]> {
  return invoke('argus:calendar:earnings', { ticker, ...params });
}

export async function getEarningsSurprises(
  ticker: string,
  params?: DateRangeParams & { limit?: number },
): Promise<EarningsSurprise[]> {
  return invoke('argus:calendar:earnings-surprises', { ticker, ...params });
}

export async function getUpcomingEarnings(
  days?: number,
  tickers?: string[],
): Promise<UpcomingEarnings[]> {
  return invoke('argus:calendar:upcoming-earnings', { days, tickers });
}

// ── COT (v2) ───────────────────────────────────────────────────────

import type { COTReport } from '@dataplat/sdk';
export type { COTReport };

export interface COTNetPositioning {
  symbol: string;
  name: string;
  reportDate: string;
  noncommercialNet: number;
  commercialNet: number;
  nonreportableNet: number;
  netChange: number | null;
}

export async function getCOTReports(
  symbol: string,
  params?: DateRangeParams & { limit?: number },
): Promise<COTReport[]> {
  return invoke('argus:cot:reports', { symbol, ...params });
}

export async function getCOTReportLatest(symbol: string): Promise<COTReport | null> {
  return invoke('argus:cot:latest', { symbol });
}

export async function getCOTSymbols(): Promise<{ symbol: string; name: string; sector: string }[]> {
  return invoke('argus:cot:symbols');
}

export async function getCOTReportsBySector(
  sector: string,
  params?: DateRangeParams,
): Promise<COTReport[]> {
  return invoke('argus:cot:by-sector', { sector, ...params });
}

export async function getCOTNetPositioning(): Promise<COTNetPositioning[]> {
  return invoke('argus:cot:net-positioning');
}

// ── Gov Trading (v2) ───────────────────────────────────────────────

import type { SenateTrade, HouseTrade } from '@dataplat/sdk';
export type { SenateTrade, HouseTrade };

export interface GovTradingVolume {
  ticker: string;
  senateBuyCount: number;
  senateSellCount: number;
  houseBuyCount: number;
  houseSellCount: number;
}

export async function getSenateTradesByTicker(
  params: { ticker: string; limit?: number } & DateRangeParams,
): Promise<SenateTrade[]> {
  return invoke('argus:gov:senate-by-ticker', params);
}

export async function getLatestSenateTrades(
  params?: { limit?: number } & DateRangeParams,
): Promise<SenateTrade[]> {
  return invoke('argus:gov:senate-latest', params);
}

export async function getHouseTradesByTicker(
  params: { ticker: string; limit?: number } & DateRangeParams,
): Promise<HouseTrade[]> {
  return invoke('argus:gov:house-by-ticker', params);
}

export async function getLatestHouseTrades(
  params?: { limit?: number } & DateRangeParams,
): Promise<HouseTrade[]> {
  return invoke('argus:gov:house-latest', params);
}

export async function getGovTradingVolume(
  params: { tickers: string[] } & DateRangeParams,
): Promise<GovTradingVolume[]> {
  return invoke('argus:gov:volume', params);
}

// ── News (v2) ──────────────────────────────────────────────────────

import type { NewsArticle, NewsCategory } from '@dataplat/sdk';
export type { NewsArticle, NewsCategory };

export async function getNewsByTicker(
  params: { ticker: string; category?: NewsCategory; limit?: number } & DateRangeParams,
): Promise<NewsArticle[]> {
  return invoke('argus:news:by-ticker', params);
}

export async function getLatestNews(
  params?: { category?: NewsCategory; limit?: number },
): Promise<NewsArticle[]> {
  return invoke('argus:news:latest', params);
}

export async function getNewsCountByTicker(
  params: { tickers: string[] } & DateRangeParams,
): Promise<{ ticker: string; count: number }[]> {
  return invoke('argus:news:count', params);
}

// ── Crypto (v2) ────────────────────────────────────────────────────

import type {
  CryptoOHLCVDaily,
  CryptoOHLCVIntraday,
  CryptoOHLCVParams,
  CryptoIntradayParams,
  CryptoIntradayInterval,
} from '@dataplat/sdk';

export type {
  CryptoOHLCVDaily, CryptoOHLCVIntraday, CryptoOHLCVParams,
  CryptoIntradayParams, CryptoIntradayInterval,
};

export async function getCryptoDaily(params: CryptoOHLCVParams): Promise<CryptoOHLCVDaily[]> {
  return invoke('argus:crypto:daily', params);
}

export async function getCryptoDailyMulti(
  symbols: string[], start?: string, end?: string,
): Promise<CryptoOHLCVDaily[]> {
  return invoke('argus:crypto:daily-multi', { symbols, start, end });
}

export async function getCryptoIntraday(
  params: CryptoIntradayParams,
): Promise<CryptoOHLCVIntraday[]> {
  return invoke('argus:crypto:intraday', params);
}

export async function getCryptoLatest(symbol: string): Promise<CryptoOHLCVDaily | null> {
  return invoke('argus:crypto:latest', { symbol });
}

export async function getCryptoSymbols(): Promise<string[]> {
  return invoke('argus:crypto:symbols');
}

// ── Forex (v2) ─────────────────────────────────────────────────────

import type {
  ForexOHLCVDaily,
  ForexOHLCVIntraday,
  ForexOHLCVParams,
  ForexIntradayParams,
  ForexIntradayInterval,
} from '@dataplat/sdk';

export type {
  ForexOHLCVDaily, ForexOHLCVIntraday, ForexOHLCVParams,
  ForexIntradayParams, ForexIntradayInterval,
};

export async function getForexDaily(params: ForexOHLCVParams): Promise<ForexOHLCVDaily[]> {
  return invoke('argus:forex:daily', params);
}

export async function getForexDailyMulti(
  symbols: string[], start?: string, end?: string,
): Promise<ForexOHLCVDaily[]> {
  return invoke('argus:forex:daily-multi', { symbols, start, end });
}

export async function getForexIntraday(
  params: ForexIntradayParams,
): Promise<ForexOHLCVIntraday[]> {
  return invoke('argus:forex:intraday', params);
}

export async function getForexLatest(symbol: string): Promise<ForexOHLCVDaily | null> {
  return invoke('argus:forex:latest', { symbol });
}

export async function getForexSymbols(): Promise<string[]> {
  return invoke('argus:forex:symbols');
}

// ── Indexes (v2) ───────────────────────────────────────────────────

import type {
  IndexOHLCVDaily,
  IndexOHLCVIntraday,
  IndexOHLCVParams,
  IndexIntradayParams,
  IndexIntradayInterval,
} from '@dataplat/sdk';

export type {
  IndexOHLCVDaily, IndexOHLCVIntraday, IndexOHLCVParams,
  IndexIntradayParams, IndexIntradayInterval,
};

export async function getIndexDaily(params: IndexOHLCVParams): Promise<IndexOHLCVDaily[]> {
  return invoke('argus:indexes:daily', params);
}

export async function getIndexDailyMulti(
  symbols: string[], start?: string, end?: string,
): Promise<IndexOHLCVDaily[]> {
  return invoke('argus:indexes:daily-multi', { symbols, start, end });
}

export async function getIndexIntraday(
  params: IndexIntradayParams,
): Promise<IndexOHLCVIntraday[]> {
  return invoke('argus:indexes:intraday', params);
}

export async function getIndexLatest(symbol: string): Promise<IndexOHLCVDaily | null> {
  return invoke('argus:indexes:latest', { symbol });
}

export async function getIndexSymbols(): Promise<string[]> {
  return invoke('argus:indexes:symbols');
}

// ── ETF (v2) ───────────────────────────────────────────────────────

import type {
  ETFInfo,
  ETFHolding,
  ETFSectorWeighting,
  ETFCountryWeighting,
  ETFAssetExposure,
} from '@dataplat/sdk';

export type {
  ETFInfo, ETFHolding, ETFSectorWeighting, ETFCountryWeighting, ETFAssetExposure,
};

export async function getETFInfo(symbol: string): Promise<ETFInfo | null> {
  return invoke('argus:etf:info', { symbol });
}

export async function getETFInfoMulti(symbols: string[]): Promise<ETFInfo[]> {
  return invoke('argus:etf:info-multi', { symbols });
}

export async function searchETFs(query: string, limit?: number): Promise<ETFInfo[]> {
  return invoke('argus:etf:search', { query, limit });
}

export async function getETFHoldings(
  etfSymbol: string, asOfDate?: string,
): Promise<ETFHolding[]> {
  return invoke('argus:etf:holdings', { etfSymbol, asOfDate });
}

export async function getETFSectorWeightings(
  etfSymbol: string, asOfDate?: string,
): Promise<ETFSectorWeighting[]> {
  return invoke('argus:etf:sectors', { etfSymbol, asOfDate });
}

export async function getETFCountryWeightings(
  etfSymbol: string, asOfDate?: string,
): Promise<ETFCountryWeighting[]> {
  return invoke('argus:etf:countries', { etfSymbol, asOfDate });
}

export async function getETFsHoldingAsset(
  holdingSymbol: string, limit?: number,
): Promise<ETFAssetExposure[]> {
  return invoke('argus:etf:reverse-lookup', { holdingSymbol, limit });
}

export async function getETFSymbols(): Promise<string[]> {
  return invoke('argus:etf:symbols');
}

// ── Company extras (v2) ────────────────────────────────────────────
//
// `getInstitutionalHolders13DG` returns the v2 row-level 13D/13G shape exposed
// from the SDK as `InstitutionalHolder`. We rename it here to `InstitutionalHolder13DG`
// so consumers don't collide with the v1-compat shape returned by `getInstitutionalHolders`.

import type {
  CompanyExecutive,
  CompanyPeer,
  ShareFloat,
  MarketCapHistory,
  MergerAcquisition,
  InstitutionalHolder as InstitutionalHolder13DG,
} from '@dataplat/sdk';

export type {
  CompanyExecutive, CompanyPeer, ShareFloat, MarketCapHistory, MergerAcquisition,
  InstitutionalHolder13DG,
};

export async function getCompanyExecutives(
  ticker: string, year?: number,
): Promise<CompanyExecutive[]> {
  return invoke('argus:company:executives', { ticker, year });
}

export async function getCompanyPeers(ticker: string): Promise<CompanyPeer[]> {
  return invoke('argus:company:peers', { ticker });
}

export async function getShareFloat(
  ticker: string, limit?: number,
): Promise<ShareFloat[]> {
  return invoke('argus:company:share-float', { ticker, limit });
}

export async function getLatestShareFloat(ticker: string): Promise<ShareFloat | null> {
  return invoke('argus:company:share-float-latest', { ticker });
}

export async function getMarketCapHistory(
  ticker: string, start?: string, end?: string,
): Promise<MarketCapHistory[]> {
  return invoke('argus:company:market-cap', { ticker, start, end });
}

export async function getMergersAcquisitions(
  ticker: string, limit?: number,
): Promise<MergerAcquisition[]> {
  return invoke('argus:company:m-and-a', { ticker, limit });
}

export async function searchMergersAcquisitions(
  query: string, limit?: number,
): Promise<MergerAcquisition[]> {
  return invoke('argus:company:m-and-a-search', { query, limit });
}

export async function getInstitutionalHolders13DG(
  ticker: string, limit?: number,
): Promise<InstitutionalHolder13DG[]> {
  return invoke('argus:company:institutional-13dg', { ticker, limit });
}

export async function getInstitutionalHolderFilings(
  reporterName: string, limit?: number,
): Promise<InstitutionalHolder13DG[]> {
  return invoke('argus:company:institutional-by-reporter', { reporterName, limit });
}

// ── Metrics (FMP-computed, v2) ─────────────────────────────────────

import type {
  FinancialRatios,
  FinancialRatiosTTM,
  KeyMetrics,
  KeyMetricsTTM,
  GrowthMetrics,
  EnterpriseValue,
  DCFValuation,
  DCFValuationFlavor,
  OwnerEarnings,
  FinancialScores,
  FiscalPeriodMetric,
} from '@dataplat/sdk';

export type {
  FinancialRatios, FinancialRatiosTTM, KeyMetrics, KeyMetricsTTM, GrowthMetrics,
  EnterpriseValue, DCFValuation, DCFValuationFlavor, OwnerEarnings, FinancialScores,
  FiscalPeriodMetric,
};

export async function getFinancialRatios(
  symbol: string, period?: FiscalPeriodMetric, limit?: number,
): Promise<FinancialRatios[]> {
  return invoke('argus:metrics:ratios', { symbol, period, limit });
}

export async function getFinancialRatiosTTM(symbol: string): Promise<FinancialRatiosTTM | null> {
  return invoke('argus:metrics:ratios-ttm', { symbol });
}

export async function getKeyMetrics(
  symbol: string, period?: FiscalPeriodMetric, limit?: number,
): Promise<KeyMetrics[]> {
  return invoke('argus:metrics:key-metrics', { symbol, period, limit });
}

export async function getKeyMetricsTTM(symbol: string): Promise<KeyMetricsTTM | null> {
  return invoke('argus:metrics:key-metrics-ttm', { symbol });
}

export async function getGrowthMetrics(
  symbol: string, period?: FiscalPeriodMetric, limit?: number,
): Promise<GrowthMetrics[]> {
  return invoke('argus:metrics:growth', { symbol, period, limit });
}

export async function getEnterpriseValue(
  symbol: string, start?: string, end?: string,
): Promise<EnterpriseValue[]> {
  return invoke('argus:metrics:enterprise-value', { symbol, start, end });
}

export async function getDCFValuation(
  symbol: string, flavor?: DCFValuationFlavor,
): Promise<DCFValuation[]> {
  return invoke('argus:metrics:dcf', { symbol, flavor });
}

export async function getOwnerEarnings(
  symbol: string, period?: FiscalPeriodMetric, limit?: number,
): Promise<OwnerEarnings[]> {
  return invoke('argus:metrics:owner-earnings', { symbol, period, limit });
}

export async function getFinancialScores(symbol: string): Promise<FinancialScores | null> {
  return invoke('argus:metrics:scores', { symbol });
}

// ── EIA extras (v2) ────────────────────────────────────────────────

import type { EIAPetroleumWeekly, EIAPetroleumMonthly } from '@dataplat/sdk';
export type { EIAPetroleumWeekly, EIAPetroleumMonthly };

export interface PetroleumSupplyDemand {
  date: string;
  crudeProduction: number | null;
  crudeImports: number | null;
  crudeExports: number | null;
  crudeNetImports: number | null;
  crudeStocks: number | null;
  sprStocks: number | null;
  totalStocks: number | null;
  productSupplied: number | null;
  refineryUtilization: number | null;
  daysOfSupply: number | null;
  crudeStocksWow: number | null;
  sprStocksWow: number | null;
}

export async function getEIAPetroleumWeeklyLatest(): Promise<EIAPetroleumWeekly | null> {
  return invoke('argus:eia:weekly-latest');
}

export async function getEIAPetroleumMonthly(
  params?: DateRangeParams,
): Promise<EIAPetroleumMonthly[]> {
  return invoke('argus:eia:monthly', params);
}

export async function getPetroleumSupplyDemand(
  params?: DateRangeParams,
): Promise<PetroleumSupplyDemand[]> {
  return invoke('argus:eia:supply-demand', params);
}

// ── Extras: market / options / macro ───────────────────────────────

export async function getSparkline(ticker: string, days?: number): Promise<MiniBar[]> {
  return invoke('argus:market:sparkline-one', { ticker, days });
}

export async function getLatestTradeDate(underlying: string): Promise<string | null> {
  return invoke('argus:options:latest-trade-date', { underlying });
}

export async function getYieldCurveTimeSeries(
  dates: string[],
): Promise<{ date: string; curve: YieldCurvePoint[] }[]> {
  return invoke('argus:macro:yieldcurve-multi', { dates });
}

// ── Status ─────────────────────────────────────────────────────────

export async function ping(): Promise<boolean> {
  return invoke('argus:status:ping');
}
