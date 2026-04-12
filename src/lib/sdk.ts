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
} from '@dataplat/sdk';

async function invoke<T>(channel: string, data?: unknown): Promise<T> {
  return window.argus.invoke(channel, data) as Promise<T>;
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
  InstitutionalHolder,
  MaterialEvent,
  SecFiling,
  DilutionSnapshot,
  DilutionTimeSeriesPoint,
} from '@dataplat/sdk';

export type { MarketBreadth, HighLowCounts, HighLowTicker, NotableInsiderBuy, UpcomingDividend };
export type { InsiderTrade, InsiderMonthly, InstitutionalHolder, MaterialEvent, SecFiling, DilutionSnapshot, DilutionTimeSeriesPoint };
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

// ── Status ─────────────────────────────────────────────────────────

export async function ping(): Promise<boolean> {
  return invoke('argus:status:ping');
}
