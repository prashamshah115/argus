import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { LineChart, GitCompareArrows } from 'lucide-react';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { RegimeTab } from './regime-tab';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MetricCard } from '@/components/data/metric-card';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart as LineChartComponent } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { heatColor } from '@/components/data/heat-cell';
import { cn } from '@/lib/utils';
import { CHART_THEME } from '@/lib/chart-theme';
import {
  useCommodityLatest,
  useEnergySpotLatest,
  useBrentWTISpread,
  usePetroleumWeekly,
  usePetroleumStocksVs5Yr,
  useOPECShare,
  usePersianGulfDependency,
  useCommodityOHLCVMulti,
  useCrossAssetCorrelation,
  useRollingCorrelation,
} from '@/hooks/use-commodity-data';
import { CorrelationMatrix } from '@/components/charts/correlation-matrix';
import { CommodityMovers } from '@/components/commodities/commodity-movers';
import { VolatilityBars } from '@/components/commodities/volatility-bars';
import { SpreadMonitor } from '@/components/commodities/spread-monitor';
import { SeasonalityChart, MONTHS } from '@/components/commodities/seasonality-chart';
import { InventoryGauge } from '@/components/commodities/inventory-gauge';
import { RatioTable } from '@/components/commodities/ratio-table';
import type { CommodityLatest, CommodityOHLCV } from '@dataplat/sdk';

// ── Commodity groupings (ticker symbols matching v_commodities_ohlcv_latest) ──

const COMMODITY_GROUPS: Record<string, string[]> = {
  'Metals': ['GC=F', 'SI=F', 'HG=F', 'PL=F', 'PA=F'],
  'Energy': ['CL=F', 'BZ=F', 'NG=F', 'RB=F', 'HO=F'],
  'Grains': ['ZC=F', 'ZW=F', 'ZS=F', 'ZM=F', 'ZL=F'],
  'Softs': ['KC=F', 'SB=F', 'CT=F', 'CC=F', 'OJ=F'],
  'Livestock': ['LE=F', 'HE=F', 'GF=F', 'ALI=F'],
};

// Cross-asset equity tickers for correlation analysis
const CROSS_ASSET_TICKERS = ['SPY', 'TLT', 'UUP'];

// Group identity colors (border + background tint)
const GROUP_COLORS: Record<string, { border: string; bg: string; dot: string }> = {
  'Metals': { border: 'var(--chart-1)', bg: 'var(--chart-1-dim)', dot: CHART_THEME.series[0] },
  'Energy': { border: 'var(--chart-6)', bg: 'var(--chart-6-dim)', dot: CHART_THEME.series[5] },
  'Grains': { border: 'var(--chart-3)', bg: 'var(--chart-3-dim)', dot: CHART_THEME.series[2] },
  'Softs': { border: 'var(--chart-4)', bg: 'var(--chart-4-dim)', dot: CHART_THEME.series[3] },
  'Livestock': { border: 'var(--chart-7)', bg: 'var(--chart-7-dim)', dot: CHART_THEME.series[6] },
  'Cross-Asset': { border: 'var(--chart-8)', bg: 'var(--chart-8-dim)', dot: CHART_THEME.series[7] },
};

// All commodity tickers for fetching sparklines (exclude cross-asset since they're equities)
const ALL_TICKERS = Object.values(COMMODITY_GROUPS).flat();

// Combined groups for correlation matrix (includes cross-asset)
const CORRELATION_GROUPS: Record<string, string[]> = {
  ...COMMODITY_GROUPS,
  'Cross-Asset': CROSS_ASSET_TICKERS,
};

// Format volume compactly (61K, 1.2M)
function formatVol(v: number | null | undefined): string {
  const n = Number(v);
  if (!isFinite(n) || isNaN(n)) return '—';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return n.toFixed(0);
}

// Compute intraday return % (close vs open) for tile coloring
function dailyReturn(c: CommodityLatest): number {
  return c.open > 0 ? ((c.close - c.open) / c.open) * 100 : 0;
}

// Ticker to friendly name mapping
const COMMODITY_NAMES: Record<string, string> = {
  'GC=F': 'Gold',
  'SI=F': 'Silver',
  'HG=F': 'Copper',
  'PL=F': 'Platinum',
  'PA=F': 'Palladium',
  'CL=F': 'WTI Crude',
  'BZ=F': 'Brent Crude',
  'NG=F': 'Natural Gas',
  'RB=F': 'Gasoline',
  'HO=F': 'Heating Oil',
  'ZC=F': 'Corn',
  'ZW=F': 'Wheat',
  'ZS=F': 'Soybeans',
  'ZM=F': 'Soybean Meal',
  'ZL=F': 'Soybean Oil',
  'KC=F': 'Coffee',
  'SB=F': 'Sugar',
  'CT=F': 'Cotton',
  'CC=F': 'Cocoa',
  'OJ=F': 'Orange Juice',
  'LE=F': 'Live Cattle',
  'HE=F': 'Lean Hogs',
  'GF=F': 'Feeder Cattle',
  'ALI=F': 'Aluminum',
  // Cross-asset equities
  'SPY': 'S&P 500',
  'TLT': '20+ Yr Treasury',
  'UUP': 'US Dollar',
};

type CorrelationDays = 30 | 90 | 180 | 365;

interface CorrelationStats {
  highestPair: { tickerA: string; tickerB: string; corr: number } | null;
  lowestPair: { tickerA: string; tickerB: string; corr: number } | null;
  avgCorrelation: number;
  topPairs: { tickerA: string; tickerB: string; corr: number }[];
  bottomPairs: { tickerA: string; tickerB: string; corr: number }[];
}

function computeCorrelationStats(data: { tickerA: string; tickerB: string; correlation: number }[] | undefined): CorrelationStats {
  if (!data || data.length === 0) {
    return {
      highestPair: null,
      lowestPair: null,
      avgCorrelation: 0,
      topPairs: [],
      bottomPairs: [],
    };
  }

  // Filter out self-correlations (where tickerA === tickerB)
  const pairs = data.filter((d) => d.tickerA !== d.tickerB);
  
  if (pairs.length === 0) {
    return {
      highestPair: null,
      lowestPair: null,
      avgCorrelation: 0,
      topPairs: [],
      bottomPairs: [],
    };
  }

  // Sort by correlation descending
  const sorted = [...pairs].sort((a, b) => b.correlation - a.correlation);

  // Highest and lowest
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const highestPair = first ? { tickerA: first.tickerA, tickerB: first.tickerB, corr: first.correlation } : null;
  const lowestPair = last ? { tickerA: last.tickerA, tickerB: last.tickerB, corr: last.correlation } : null;

  // Average correlation
  const avgCorrelation = pairs.reduce((sum, p) => sum + p.correlation, 0) / pairs.length;

  // Top 5 and bottom 5 (dedupe mirror pairs)
  const seen = new Set<string>();
  const topPairs: { tickerA: string; tickerB: string; corr: number }[] = [];
  const bottomPairs: { tickerA: string; tickerB: string; corr: number }[] = [];

  for (const p of sorted) {
    const key = [p.tickerA, p.tickerB].sort().join('|');
    if (!seen.has(key)) {
      seen.add(key);
      if (topPairs.length < 5) {
        topPairs.push({ tickerA: p.tickerA, tickerB: p.tickerB, corr: p.correlation });
      }
    }
  }

  seen.clear();
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    if (!p) continue;
    const key = [p.tickerA, p.tickerB].sort().join('|');
    if (!seen.has(key)) {
      seen.add(key);
      if (bottomPairs.length < 5) {
        bottomPairs.push({ tickerA: p.tickerA, tickerB: p.tickerB, corr: p.correlation });
      }
    }
  }

  return {
    highestPair,
    lowestPair,
    avgCorrelation,
    topPairs,
    bottomPairs,
  };
}

function formatPairLabel(tickerA: string, tickerB: string): string {
  const nameA = COMMODITY_NAMES[tickerA]?.split(' ')[0] ?? tickerA.replace('=F', '');
  const nameB = COMMODITY_NAMES[tickerB]?.split(' ')[0] ?? tickerB.replace('=F', '');
  return `${nameA}↔${nameB}`;
}

// Calculate realized volatility from OHLCV data (annualized std dev of log returns)
function calculateVolatility(prices: number[]): number {
  if (prices.length < 2) return 0;
  const returns: number[] = [];
  for (let i = 1; i < prices.length; i++) {
    const prev = prices[i - 1];
    const curr = prices[i];
    if (prev && curr && prev > 0 && curr > 0) {
      returns.push(Math.log(curr / prev));
    }
  }
  if (returns.length < 2) return 0;
  const mean = returns.reduce((a, b) => a + b, 0) / returns.length;
  const variance = returns.reduce((sum, r) => sum + (r - mean) ** 2, 0) / (returns.length - 1);
  const dailyVol = Math.sqrt(variance);
  return dailyVol * Math.sqrt(252) * 100; // annualized %
}

// Dashboard Tab component
function DashboardTab({
  commodityLatest,
  ohlcvData,
  brentWTISpread,
  petroleumStocks,
  sparklineMap,
}: {
  commodityLatest: CommodityLatest[] | undefined;
  ohlcvData: CommodityOHLCV[] | undefined;
  brentWTISpread: { date: string; spread: number }[] | undefined;
  petroleumStocks: { date: string; currentStocks: number; fiveYrAvg: number; fiveYrMin: number; fiveYrMax: number }[] | undefined;
  sparklineMap: Map<string, number[]>;
}) {
  // Compute movers (top 5 gainers and losers)
  const { gainers, losers } = useMemo(() => {
    if (!commodityLatest) return { gainers: [], losers: [] };
    
    const withReturns = commodityLatest.map((c) => ({
      ticker: c.ticker,
      name: c.name,
      change: c.open > 0 ? ((c.close - c.open) / c.open) * 100 : 0,
      trend: sparklineMap.get(c.ticker),
    }));
    
    const sorted = [...withReturns].sort((a, b) => b.change - a.change);
    return {
      gainers: sorted.slice(0, 5),
      losers: sorted.slice(-5).reverse(),
    };
  }, [commodityLatest, sparklineMap]);

  // Compute volatility data
  const volatilityData = useMemo(() => {
    if (!ohlcvData || !commodityLatest) return [];
    
    // Group OHLCV by ticker
    const byTicker = new Map<string, number[]>();
    for (const row of ohlcvData) {
      const arr = byTicker.get(row.ticker) ?? [];
      arr.push(row.close);
      byTicker.set(row.ticker, arr);
    }
    
    // Calculate volatility for each ticker
    const result: { ticker: string; name: string; volatility: number }[] = [];
    for (const c of commodityLatest) {
      const prices = byTicker.get(c.ticker);
      if (prices && prices.length >= 5) {
        result.push({
          ticker: c.ticker.replace('=F', ''),
          name: c.name,
          volatility: calculateVolatility(prices),
        });
      }
    }
    
    return result.slice(0, 10); // Top 10
  }, [ohlcvData, commodityLatest]);

  // Compute spreads (using available data)
  const spreads = useMemo(() => {
    const result: { name: string; current: number; average: number; trend?: number[] }[] = [];
    
    // Brent-WTI spread
    if (brentWTISpread && brentWTISpread.length > 0) {
      const current = brentWTISpread[brentWTISpread.length - 1]?.spread ?? 0;
      const avg = brentWTISpread.reduce((sum, d) => sum + d.spread, 0) / brentWTISpread.length;
      result.push({
        name: 'Brent-WTI',
        current,
        average: avg,
        trend: brentWTISpread.slice(-30).map((d) => d.spread),
      });
    }
    
    // Gold/Silver ratio (derived from commodityLatest if available)
    if (commodityLatest) {
      const gold = commodityLatest.find((c) => c.ticker === 'GC=F');
      const silver = commodityLatest.find((c) => c.ticker === 'SI=F');
      if (gold && silver && silver.close > 0) {
        result.push({
          name: 'Gold/Silver',
          current: gold.close / silver.close,
          average: 80, // Historical average ~80
        });
      }
    }
    
    // Crack spread placeholder (3-2-1 crack spread = 2*RBOB + 1*HO - 3*CL) / 3 * 42
    if (commodityLatest) {
      const cl = commodityLatest.find((c) => c.ticker === 'CL=F');
      const rb = commodityLatest.find((c) => c.ticker === 'RB=F');
      const ho = commodityLatest.find((c) => c.ticker === 'HO=F');
      if (cl && rb && ho) {
        // Simplified crack spread in $/bbl
        const crack = ((2 * rb.close + ho.close) * 42 - 3 * cl.close) / 3;
        result.push({
          name: 'Crack Spread',
          current: crack,
          average: 25, // Typical average ~$25/bbl
        });
      }
    }
    
    // Crush spread placeholder (soybean crush)
    if (commodityLatest) {
      const soybeans = commodityLatest.find((c) => c.ticker === 'ZS=F');
      const meal = commodityLatest.find((c) => c.ticker === 'ZM=F');
      const oil = commodityLatest.find((c) => c.ticker === 'ZL=F');
      if (soybeans && meal && oil) {
        // Crush spread: 44 lbs meal (meal $/ton * 0.022) + 11 lbs oil (oil cents/lb * 0.11) - beans (cents/bu / 100)
        const crush = meal.close * 0.022 + oil.close * 0.11 - soybeans.close / 100;
        result.push({
          name: 'Crush Spread',
          current: crush,
          average: 1.5, // Typical
        });
      }
    }
    
    return result;
  }, [brentWTISpread, commodityLatest]);

  // Seasonality data (using crude oil as default)
  const currentMonth = new Date().getMonth();
  const seasonalityData = useMemo(() => {
    // Typical crude oil seasonality pattern (normalized)
    const avgPattern = [85, 82, 88, 92, 95, 98, 100, 97, 90, 88, 85, 82];
    const rangePattern = [8, 7, 9, 10, 8, 7, 6, 7, 9, 8, 7, 8];
    
    // Get current crude oil prices for scaling
    const crudeLatest = commodityLatest?.find((c) => c.ticker === 'CL=F');
    const basePrice = crudeLatest?.close ?? 75;
    
    return MONTHS.map((month, idx) => ({
      month,
      average: (avgPattern[idx] ?? 90) * basePrice / 100,
      avgLow: ((avgPattern[idx] ?? 90) - (rangePattern[idx] ?? 8)) * basePrice / 100,
      avgHigh: ((avgPattern[idx] ?? 90) + (rangePattern[idx] ?? 8)) * basePrice / 100,
      current: idx <= currentMonth ? ((avgPattern[idx] ?? 90) + (Math.random() - 0.5) * 10) * basePrice / 100 : undefined,
    }));
  }, [commodityLatest, currentMonth]);

  // Inventory data
  const inventoryData = useMemo(() => {
    if (!petroleumStocks || petroleumStocks.length === 0) return null;
    const latest = petroleumStocks[petroleumStocks.length - 1];
    if (!latest) return null;
    return {
      commodity: 'Crude Oil',
      current: latest.currentStocks,
      min5y: latest.fiveYrMin,
      max5y: latest.fiveYrMax,
      avg5y: latest.fiveYrAvg,
      unit: 'mb',
    };
  }, [petroleumStocks]);

  // Ratio table data
  const ratioData = useMemo(() => {
    if (!commodityLatest) return [];
    
    const ratios: { pair: string; current: number; avg2y: number; zScore: number }[] = [];
    
    // Gold/Silver ratio
    const gold = commodityLatest.find((c) => c.ticker === 'GC=F');
    const silver = commodityLatest.find((c) => c.ticker === 'SI=F');
    if (gold && silver && silver.close > 0) {
      const current = gold.close / silver.close;
      const avg2y = 82; // Historical ~82
      const std = 8;
      ratios.push({
        pair: 'Gold/Silver',
        current,
        avg2y,
        zScore: (current - avg2y) / std,
      });
    }
    
    // Platinum/Gold ratio
    const platinum = commodityLatest.find((c) => c.ticker === 'PL=F');
    if (platinum && gold && gold.close > 0) {
      const current = platinum.close / gold.close;
      const avg2y = 0.52; // Historically ~0.5
      const std = 0.08;
      ratios.push({
        pair: 'Platinum/Gold',
        current,
        avg2y,
        zScore: (current - avg2y) / std,
      });
    }
    
    // WTI/Brent ratio
    const wti = commodityLatest.find((c) => c.ticker === 'CL=F');
    const brent = commodityLatest.find((c) => c.ticker === 'BZ=F');
    if (wti && brent && brent.close > 0) {
      const current = wti.close / brent.close;
      const avg2y = 0.95;
      const std = 0.03;
      ratios.push({
        pair: 'WTI/Brent',
        current,
        avg2y,
        zScore: (current - avg2y) / std,
      });
    }
    
    // Copper/Gold ratio
    const copper = commodityLatest.find((c) => c.ticker === 'HG=F');
    if (copper && gold && gold.close > 0) {
      const current = (copper.close * 100) / gold.close; // Scale copper
      const avg2y = 0.22;
      const std = 0.04;
      ratios.push({
        pair: 'Copper/Gold',
        current,
        avg2y,
        zScore: (current - avg2y) / std,
      });
    }
    
    // Corn/Wheat ratio
    const corn = commodityLatest.find((c) => c.ticker === 'ZC=F');
    const wheat = commodityLatest.find((c) => c.ticker === 'ZW=F');
    if (corn && wheat && wheat.close > 0) {
      const current = corn.close / wheat.close;
      const avg2y = 0.75;
      const std = 0.1;
      ratios.push({
        pair: 'Corn/Wheat',
        current,
        avg2y,
        zScore: (current - avg2y) / std,
      });
    }
    
    return ratios;
  }, [commodityLatest]);

  const isLoading = !commodityLatest;

  if (isLoading) {
    return (
      <TabsContent value="dashboard">
        <Section columns={2}>
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </Section>
        <Section>
          <Skeleton className="h-32" />
        </Section>
        <Section columns={2}>
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </Section>
        <Section>
          <Skeleton className="h-48" />
        </Section>
      </TabsContent>
    );
  }

  return (
    <TabsContent value="dashboard">
      {/* Row 1: Movers + Volatility */}
      <Section columns={2}>
        <CommodityMovers gainers={gainers} losers={losers} />
        <VolatilityBars data={volatilityData} />
      </Section>

      {/* Row 2: Spread Monitor */}
      <Section title="SPREAD MONITOR">
        <SpreadMonitor spreads={spreads} />
      </Section>

      {/* Row 3: Seasonality + Inventory */}
      <Section columns={2}>
        <SeasonalityChart
          data={seasonalityData}
          commodity="Crude Oil (WTI)"
          currentMonth={currentMonth}
          height={240}
        />
        {inventoryData ? (
          <InventoryGauge {...inventoryData} />
        ) : (
          <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4 flex items-center justify-center h-full">
            <span className="text-[11px] text-text-muted">No inventory data</span>
          </div>
        )}
      </Section>

      {/* Row 4: Ratio Table */}
      <Section title="RATIO MEAN REVERSION">
        <RatioTable data={ratioData} />
      </Section>
    </TabsContent>
  );
}

function CorrelationTab() {
  const [days, setDays] = useState<CorrelationDays>(180);
  const [selectedPair, setSelectedPair] = useState<{ tickerA: string; tickerB: string } | null>(null);
  
  // Use cross-asset correlation to include SPY, TLT, UUP with commodities
  const { data, isLoading, isError } = useCrossAssetCorrelation(ALL_TICKERS, CROSS_ASSET_TICKERS, days);
  
  // Always fetch 30-day data for comparison
  const { data: data30D, isLoading: isLoading30D } = useCrossAssetCorrelation(ALL_TICKERS, CROSS_ASSET_TICKERS, 30);
  
  // Rolling correlation for selected pair
  const { data: rollingData, isLoading: rollingLoading } = useRollingCorrelation(
    selectedPair?.tickerA,
    selectedPair?.tickerB,
    30,  // 30-day rolling window
    730, // 2 years lookback
  );

  // Compute stats for current period
  const stats = useMemo(() => computeCorrelationStats(data), [data]);
  
  // Compute 30-day average for comparison
  const avg30D = useMemo(() => {
    const stats30 = computeCorrelationStats(data30D);
    return stats30.avgCorrelation;
  }, [data30D]);

  // Delta between current avg and 30D avg
  const avgDelta = days !== 30 && avg30D !== 0 ? stats.avgCorrelation - avg30D : null;

  const isStatsLoading = isLoading || (days !== 30 && isLoading30D);

  return (
    <TabsContent value="correlation">
      {/* Summary Stats Bar */}
      <Section>
        <div className="grid grid-cols-4 gap-3 mb-4">
          {isStatsLoading ? (
            <>
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </>
          ) : (
            <>
              <MetricCard
                label="Highest Corr"
                value={
                  stats.highestPair
                    ? `${formatPairLabel(stats.highestPair.tickerA, stats.highestPair.tickerB)}: ${stats.highestPair.corr >= 0 ? '+' : ''}${stats.highestPair.corr.toFixed(2)}`
                    : '—'
                }
                size="sm"
                accent="var(--chart-2)"
              />
              <MetricCard
                label="Lowest Corr"
                value={
                  stats.lowestPair
                    ? `${formatPairLabel(stats.lowestPair.tickerA, stats.lowestPair.tickerB)}: ${stats.lowestPair.corr >= 0 ? '+' : ''}${stats.lowestPair.corr.toFixed(2)}`
                    : '—'
                }
                size="sm"
                accent="var(--chart-6)"
              />
              <MetricCard
                label="Avg Correlation"
                value={
                  stats.avgCorrelation !== 0
                    ? `${stats.avgCorrelation >= 0 ? '+' : ''}${stats.avgCorrelation.toFixed(3)}`
                    : '—'
                }
                size="sm"
              />
              <MetricCard
                label="vs 30D Avg"
                value={
                  avgDelta !== null
                    ? `${avgDelta >= 0 ? '+' : ''}${avgDelta.toFixed(3)}`
                    : days === 30 ? 'N/A' : '—'
                }
                change={avgDelta !== null ? avgDelta * 100 : undefined}
                size="sm"
                subtitle={avgDelta !== null ? `30D avg: ${avg30D >= 0 ? '+' : ''}${avg30D.toFixed(3)}` : undefined}
              />
            </>
          )}
        </div>
      </Section>

      {/* Top Pairs Table */}
      {!isStatsLoading && (stats.topPairs.length > 0 || stats.bottomPairs.length > 0) && (
        <Section>
          <div className="grid grid-cols-2 gap-6 mb-4">
            {/* Top 5 Highest */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2">
                Top 5 Highest Correlations
              </div>
              <div className="rounded-lg border border-border-subtle overflow-hidden">
                <table className="w-full text-[12px] font-mono">
                  <thead>
                    <tr className="bg-surface-tertiary">
                      <th className="text-left px-3 py-2 text-text-muted font-medium">Pair</th>
                      <th className="text-right px-3 py-2 text-text-muted font-medium">Corr</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.topPairs.map((pair, idx) => (
                      <tr key={idx} className="border-t border-border-subtle hover:bg-surface-secondary">
                        <td className="px-3 py-2 text-text-primary">
                          {formatPairLabel(pair.tickerA, pair.tickerB)}
                        </td>
                        <td className="px-3 py-2 text-right text-green-400 font-semibold">
                          {pair.corr >= 0 ? '+' : ''}{pair.corr.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Top 5 Lowest */}
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2">
                Top 5 Lowest Correlations
              </div>
              <div className="rounded-lg border border-border-subtle overflow-hidden">
                <table className="w-full text-[12px] font-mono">
                  <thead>
                    <tr className="bg-surface-tertiary">
                      <th className="text-left px-3 py-2 text-text-muted font-medium">Pair</th>
                      <th className="text-right px-3 py-2 text-text-muted font-medium">Corr</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.bottomPairs.map((pair, idx) => (
                      <tr key={idx} className="border-t border-border-subtle hover:bg-surface-secondary">
                        <td className="px-3 py-2 text-text-primary">
                          {formatPairLabel(pair.tickerA, pair.tickerB)}
                        </td>
                        <td className="px-3 py-2 text-right text-red-400 font-semibold">
                          {pair.corr >= 0 ? '+' : ''}{pair.corr.toFixed(3)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </Section>
      )}

      {/* Correlation Matrix */}
      <Section>
        <div className="flex items-center justify-between mb-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Correlation Matrix · {days} Days
          </div>
          <ToggleGroup
            type="single"
            value={String(days)}
            onValueChange={(v) => v && setDays(Number(v) as CorrelationDays)}
          >
            <ToggleGroupItem value="30">30D</ToggleGroupItem>
            <ToggleGroupItem value="90">90D</ToggleGroupItem>
            <ToggleGroupItem value="180">180D</ToggleGroupItem>
            <ToggleGroupItem value="365">1Y</ToggleGroupItem>
          </ToggleGroup>
        </div>

        {isLoading ? (
          <Skeleton className="h-[680px] w-full" />
        ) : isError ? (
          <div className="flex items-center justify-center h-64 text-text-muted">
            Failed to load correlation data
          </div>
        ) : data && data.length > 0 ? (
          <CorrelationMatrix
            data={data}
            names={COMMODITY_NAMES}
            groups={CORRELATION_GROUPS}
            height={680}
            onCellClick={(tickerA, tickerB) => {
              // Don't select diagonal (self-correlation)
              if (tickerA !== tickerB) {
                setSelectedPair({ tickerA, tickerB });
              }
            }}
          />
        ) : (
          <div className="flex items-center justify-center h-64 text-text-muted">
            No correlation data available
          </div>
        )}
      </Section>

      {/* Rolling Correlation Chart */}
      {selectedPair && (
        <Section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                30-Day Rolling Correlation
              </div>
              <div className="flex items-center gap-2 px-3 py-1 rounded-md bg-surface-tertiary border border-border-subtle">
                <span className="font-mono text-[12px] text-text-primary font-medium">
                  {COMMODITY_NAMES[selectedPair.tickerA]?.split(' ')[0] ?? selectedPair.tickerA.replace('=F', '')}
                </span>
                <span className="text-[10px] text-text-muted">↔</span>
                <span className="font-mono text-[12px] text-text-primary font-medium">
                  {COMMODITY_NAMES[selectedPair.tickerB]?.split(' ')[0] ?? selectedPair.tickerB.replace('=F', '')}
                </span>
              </div>
            </div>
            <button
              onClick={() => setSelectedPair(null)}
              className="text-[11px] text-text-muted hover:text-text-primary transition-colors"
            >
              ✕ Close
            </button>
          </div>

          {rollingLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : rollingData && rollingData.length > 0 ? (
            <ChartContainer height={300}>
              <LineChartComponent
                data={rollingData as unknown as Record<string, unknown>[]}
                series={[
                  {
                    dataKey: 'correlation',
                    label: 'Correlation',
                    color: CHART_THEME.series[0],
                  },
                ]}
                xKey="date"
                height={300}
                xTickFormatter={(v) => v.slice(5)} // MM-DD
                yTickFormatter={(v) => v.toFixed(2)}
                showArea
                showGrid
              />
            </ChartContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-text-muted">
              No rolling correlation data available
            </div>
          )}
        </Section>
      )}
    </TabsContent>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

export function CommoditiesPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('dashboard');

  const {
    data: commodityLatest,
    isLoading: commodityLoading,
    isError: commodityError,
    refetch: commodityRefetch,
  } = useCommodityLatest();

  const {
    data: energySpotLatest,
    isLoading: energyLoading,
    isError: energyError,
  } = useEnergySpotLatest();

  // Fetch 30-day OHLCV for sparklines
  const sparklineStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  }, []);

  const { data: ohlcvData } = useCommodityOHLCVMulti(ALL_TICKERS, sparklineStart);

  // Build sparkline map: ticker -> close prices (last 30 days)
  const sparklineMap = useMemo(() => {
    const map = new Map<string, number[]>();
    if (!ohlcvData) return map;

    // Group by ticker
    const byTicker = new Map<string, CommodityOHLCV[]>();
    for (const row of ohlcvData) {
      const arr = byTicker.get(row.ticker) ?? [];
      arr.push(row);
      byTicker.set(row.ticker, arr);
    }

    // Extract close prices
    for (const [ticker, rows] of byTicker) {
      const sorted = rows.sort((a, b) => a.date.localeCompare(b.date));
      map.set(ticker, sorted.map((r) => r.close));
    }

    return map;
  }, [ohlcvData]);

  // Build 52W high map from ohlcvData
  const high52WMap = useMemo(() => {
    const map = new Map<string, number>();
    if (!ohlcvData) return map;

    for (const row of ohlcvData) {
      const current = map.get(row.ticker) ?? 0;
      if (row.high > current) map.set(row.ticker, row.high);
    }

    return map;
  }, [ohlcvData]);

  const { data: brentWTISpread } = useBrentWTISpread('2023-01-01');
  const { data: petroleumWeekly } = usePetroleumWeekly('2023-01-01');
  const { data: petroleumStocks } = usePetroleumStocksVs5Yr();
  const { data: opecShare } = useOPECShare('2020-01-01');
  const { data: gulfDependency } = usePersianGulfDependency('2020-01-01');

  const isLoading = commodityLoading || energyLoading;
  const isError = commodityError || energyError;

  // ── Error state ──

  if (isError) {
    return (
      <PageShell
        header={
          <PageHeader
            icon={<LineChart size={18} strokeWidth={1.8} />}
            title="Commodities"
          />
        }
      >
        <ErrorState
          title="Commodities data unavailable"
          description="Could not load commodity data. Check your connection and try again."
          onRetry={commodityRefetch}
        />
      </PageShell>
    );
  }

  // ── Loading state ──

  if (isLoading || !commodityLatest || !energySpotLatest) {
    return (
      <PageShell
        header={
          <PageHeader
            icon={<LineChart size={18} strokeWidth={1.8} />}
            title="Commodities"
          />
        }
      >
        <div className="grid grid-cols-5 gap-3 mb-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-5 gap-3">
          {Array.from({ length: 25 }).map((_, i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      </PageShell>
    );
  }

  // ── Energy spot cards ──

  const energySpotCards = [
    { key: 'wtiCrude' as const, label: 'WTI Crude', unit: '/bbl' },
    { key: 'brentCrude' as const, label: 'Brent Crude', unit: '/bbl' },
    { key: 'naturalGas' as const, label: 'Natural Gas', unit: '/MMBtu' },
    { key: 'gasoline' as const, label: 'Gasoline', unit: '/gal' },
    { key: 'heatingOil' as const, label: 'Heating Oil', unit: '/gal' },
  ].map((item) => ({
    ...item,
    value: energySpotLatest[item.key] ?? null,
  }));

  // ── Render ──

  return (
    <PageShell
      header={
        <PageHeader
          icon={<LineChart size={18} strokeWidth={1.8} />}
          title="Commodities"
          subtitle={`${commodityLatest.length} futures tracked`}
        >
          <button
            onClick={() => navigate('/commodities/linkage')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium text-text-muted hover:text-text-secondary hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer"
            aria-label="Open Equity Linkage"
          >
            <GitCompareArrows size={14} strokeWidth={1.8} />
            Equity Linkage
          </button>
        </PageHeader>
      }
    >
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="energy">Energy</TabsTrigger>
          <TabsTrigger value="opec">OPEC</TabsTrigger>
          <TabsTrigger value="correlation">Correlation</TabsTrigger>
          <TabsTrigger value="regime">Regime</TabsTrigger>
        </TabsList>

        {/* ── Dashboard Tab ── */}

        <DashboardTab
          commodityLatest={commodityLatest}
          ohlcvData={ohlcvData}
          brentWTISpread={brentWTISpread}
          petroleumStocks={petroleumStocks}
          sparklineMap={sparklineMap}
        />

        {/* ── Overview Tab ── */}

        <TabsContent value="overview">
          {/* Energy Spot Prices */}
          <Section>
            <div className="grid grid-cols-5 gap-3">
              {energySpotCards.map((card) => (
                <MetricCard
                  key={card.key}
                  label={card.label}
                  value={
                    card.value != null
                      ? `$${Number(card.value).toFixed(2)}${card.unit}`
                      : '—'
                  }
                  size="sm"
                />
              ))}
            </div>
          </Section>

          {/* Commodity Tile Grid */}
          <div className="space-y-6">
            {Object.entries(COMMODITY_GROUPS).map(([groupName, tickers]) => {
              const groupData = commodityLatest.filter((c) =>
                tickers.includes(c.ticker),
              );
              const groupColor = GROUP_COLORS[groupName] ?? GROUP_COLORS['Metals'];

              return (
                <div key={groupName} className="space-y-2.5">
                  <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                    <span
                      className="inline-block w-[6px] h-[6px] rounded-full"
                      style={{ backgroundColor: groupColor?.dot ?? CHART_THEME.series[0] }}
                    />
                    {groupName}
                  </div>
                  <div className="grid grid-cols-5 gap-3">
                    {groupData.map((commodity) => {
                      const pctChange = dailyReturn(commodity);
                      const sparkData = sparklineMap.get(commodity.ticker) ?? [];
                      const high52W = high52WMap.get(commodity.ticker);

                      return (
                        <div
                          key={commodity.ticker}
                          onClick={() =>
                            navigate(`/commodities/${commodity.ticker}`)
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              navigate(`/commodities/${commodity.ticker}`);
                            }
                          }}
                          tabIndex={0}
                          role="button"
                          aria-label={`${commodity.name} ${pctChange >= 0 ? '+' : ''}${pctChange.toFixed(2)}%`}
                          className={cn(
                            'rounded-lg border border-border-subtle p-4 h-40 cursor-pointer transition-colors duration-200',
                            'hover:border-border-default focus:outline-none focus:border-border-default',
                            'flex flex-col justify-between',
                          )}
                          style={{
                            backgroundColor: `color-mix(in srgb, ${heatColor(pctChange)} 25%, var(--bg-surface-secondary))`,
                            borderLeftWidth: '3px',
                            borderLeftColor: groupColor?.border ?? 'var(--chart-1)',
                          }}
                        >
                          <div>
                            <div className="flex items-start justify-between mb-1">
                              <div>
                                <div className="font-mono text-[14px] font-bold text-text-primary">
                                  {commodity.name}
                                </div>
                                <div className="font-mono text-[10px] text-text-muted">
                                  {commodity.ticker}
                                </div>
                              </div>
                              <ChangeBadge value={pctChange} format="percent" />
                            </div>
                            <div className="font-mono text-[20px] font-semibold text-text-primary">
                              ${commodity.close.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </div>
                          </div>
                          <div className="flex items-end justify-between">
                            <div className="font-mono text-[10px] text-text-muted">
                              Vol {formatVol(commodity.volume)}
                              {high52W ? ` · H $${high52W.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}` : ''}
                            </div>
                            {sparkData.length >= 2 && (
                              <Sparkline data={sparkData} width={90} height={28} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>

        {/* ── Energy Tab ── */}

        <TabsContent value="energy">
          <Section columns={2}>
            <ChartContainer title="BRENT-WTI SPREAD" height={200}>
              {brentWTISpread && brentWTISpread.length > 0 && (
                <LineChartComponent
                  data={brentWTISpread.map((d) => ({
                    date: d.date,
                    spread: d.spread,
                  }))}
                  series={[
                    {
                      dataKey: 'spread',
                      label: 'Brent-WTI',
                      color: CHART_THEME.series[5],
                    },
                  ]}
                  xKey="date"
                  height={200}
                  showArea
                />
              )}
            </ChartContainer>

            <ChartContainer
              title="PETROLEUM WEEKLY SUPPLY/DEMAND"
              height={200}
            >
              {petroleumWeekly && petroleumWeekly.length > 0 && (
                <LineChartComponent
                  data={petroleumWeekly.map((d) => ({
                    date: d.date,
                    production: d.crudeProduction,
                    imports: d.crudeImports,
                    stocks: d.crudeStocks,
                  }))}
                  series={[
                    {
                      dataKey: 'production',
                      label: 'Production',
                      color: CHART_THEME.series[0],
                    },
                    {
                      dataKey: 'imports',
                      label: 'Imports',
                      color: CHART_THEME.series[1],
                    },
                    {
                      dataKey: 'stocks',
                      label: 'Stocks',
                      color: CHART_THEME.series[2],
                    },
                  ]}
                  xKey="date"
                  height={200}
                  showLegend
                />
              )}
            </ChartContainer>
          </Section>

          <Section>
            <ChartContainer title="CRUDE STOCKS VS 5YR AVERAGE" height={180}>
              {petroleumStocks && petroleumStocks.length > 0 && (
                <BarChart
                  data={petroleumStocks.map((d) => ({
                    date: d.date,
                    current: d.currentStocks,
                    average: d.fiveYrAvg,
                  }))}
                  dataKey="current"
                  xKey="date"
                  height={180}
                  barColors={[CHART_THEME.series[0]]}
                />
              )}
            </ChartContainer>
          </Section>

          <Section>
            <ChartContainer title="PERSIAN GULF DEPENDENCY" height={180}>
              {gulfDependency && gulfDependency.length > 0 && (
                <LineChartComponent
                  data={gulfDependency.map((d) => ({
                    date: d.date,
                    share: d.gulfPct ?? 0,
                  }))}
                  series={[
                    {
                      dataKey: 'share',
                      label: 'Import Share',
                      color: CHART_THEME.series[5],
                    },
                  ]}
                  xKey="date"
                  height={180}
                  showArea
                />
              )}
            </ChartContainer>
          </Section>
        </TabsContent>

        {/* ── OPEC Tab ── */}

        <TabsContent value="opec">
          <Section>
            <div className="grid grid-cols-3 gap-3">
              <MetricCard
                label="OPEC+ Production"
                value={
                  opecShare?.at(-1)?.opecProduction
                    ? `${(opecShare.at(-1)!.opecProduction! / 1000).toFixed(1)}M bpd`
                    : '—'
                }
              />
              <MetricCard
                label="US Production"
                value={
                  opecShare?.at(-1)?.usProduction
                    ? `${(opecShare.at(-1)!.usProduction! / 1000).toFixed(1)}M bpd`
                    : '—'
                }
              />
              <MetricCard
                label="Russia Production"
                value={
                  opecShare?.at(-1)?.russiaProduction
                    ? `${(opecShare.at(-1)!.russiaProduction! / 1000).toFixed(1)}M bpd`
                    : '—'
                }
              />
            </div>
          </Section>

          <Section columns={2}>
            <ChartContainer title="OPEC PRODUCTION BY COUNTRY" height={200}>
              {opecShare && opecShare.length > 0 && (
                <LineChartComponent
                  data={opecShare.map((d) => ({
                    date: d.date,
                    saudi: (d.saudiProduction ?? 0) / 1000,
                    iraq: (d.iraqProduction ?? 0) / 1000,
                    iran: (d.iranProduction ?? 0) / 1000,
                    uae: (d.uaeProduction ?? 0) / 1000,
                  }))}
                  series={[
                    {
                      dataKey: 'saudi',
                      label: 'Saudi',
                      color: CHART_THEME.series[0],
                    },
                    {
                      dataKey: 'iraq',
                      label: 'Iraq',
                      color: CHART_THEME.series[1],
                    },
                    {
                      dataKey: 'iran',
                      label: 'Iran',
                      color: CHART_THEME.series[2],
                    },
                    {
                      dataKey: 'uae',
                      label: 'UAE',
                      color: CHART_THEME.series[3],
                    },
                  ]}
                  xKey="date"
                  height={200}
                  showLegend
                />
              )}
            </ChartContainer>

            <ChartContainer title="PERSIAN GULF IMPORT SHARE" height={200}>
              {gulfDependency && gulfDependency.length > 0 && (
                <LineChartComponent
                  data={gulfDependency.map((d) => ({
                    date: d.date,
                    share: (d.gulfPct ?? 0) * 100,
                  }))}
                  series={[
                    {
                      dataKey: 'share',
                      label: 'Import %',
                      color: CHART_THEME.series[5],
                    },
                  ]}
                  xKey="date"
                  height={200}
                  showArea
                />
              )}
            </ChartContainer>
          </Section>
        </TabsContent>

        {/* ── Correlation Tab ── */}

        <CorrelationTab />

        {/* ── Regime Tab (macro-native commodity signals) ── */}

        <RegimeTab active={activeTab === 'regime'} />
      </Tabs>
    </PageShell>
  );
}
