import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, LineChart as LineChartIcon } from 'lucide-react';
import { PageShell } from '@/components/layout/page-shell';
import { Section } from '@/components/layout/section';
import { MetricCard } from '@/components/data/metric-card';
import { ChangeBadge } from '@/components/data/change-badge';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { CommodityCandlestick } from '@/components/charts/commodity-candlestick';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { useCommodityOHLCV, useCommodityReturns, useCommoditySeasonality, useCommodityLatest, useBrentWTISpread } from '@/hooks/use-commodity-data';
import { SeasonalityChart } from '@/components/commodities/seasonality-chart';
import { SpreadMonitor } from '@/components/commodities/spread-monitor';
import { CHART_THEME } from '@/lib/chart-theme';
import type { CommodityOHLCVInterval } from '@/components/charts/commodity-candlestick';

// Candle interval options
type CandleInterval = '1d' | '1wk' | '1mo';

const INTERVALS: { label: string; value: CandleInterval }[] = [
  { label: '1D', value: '1d' },
  { label: '1W', value: '1wk' },
  { label: '1M', value: '1mo' },
];

// Fetch ALL available history
function intervalToStart(_interval: CandleInterval): string {
  return '1970-01-01';
}

// Aggregate daily bars into weekly/monthly
function aggregateBars<T extends { date: string; open: number; high: number; low: number; close: number; volume: number }>(
  bars: T[],
  interval: CandleInterval,
): T[] {
  if (interval === '1d' || bars.length === 0) return bars;

  const getKey = (date: string): string => {
    const d = new Date(date);
    if (interval === '1wk') {
      // Week start (Monday)
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const monday = new Date(d.setDate(diff));
      return monday.toISOString().slice(0, 10);
    }
    // Monthly
    return date.slice(0, 7) + '-01';
  };

  const groups = new Map<string, T[]>();
  for (const bar of bars) {
    const key = getKey(bar.date);
    const arr = groups.get(key) ?? [];
    arr.push(bar);
    groups.set(key, arr);
  }

  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, group]) => {
      const sorted = group.sort((a, b) => a.date.localeCompare(b.date));
      return {
        ...sorted[0]!,
        date: key,
        open: Number(sorted[0]!.open),
        high: Math.max(...sorted.map((b) => Number(b.high))),
        low: Math.min(...sorted.map((b) => Number(b.low))),
        close: Number(sorted[sorted.length - 1]!.close),
        volume: sorted.reduce((sum, b) => sum + Number(b.volume), 0),
      };
    });
}

/** Compute returns statistics from an array of return data. */
function computeStats(returns: { returnPct: number | null }[]) {
  const validReturns = returns
    .map((r) => r.returnPct)
    .filter((v): v is number => v != null);

  if (validReturns.length === 0) return null;

  const n = validReturns.length;
  const mean = validReturns.reduce((s, v) => s + v, 0) / n;
  const variance = validReturns.reduce((s, v) => s + (v - mean) ** 2, 0) / n;
  const dailyVol = Math.sqrt(variance);
  const annualizedVol = dailyVol * Math.sqrt(252);

  // Max drawdown: find the largest peak-to-trough decline
  let peak = 0;
  let maxDrawdown = 0;
  let cumulative = 0;
  for (const r of validReturns) {
    cumulative += r;
    if (cumulative > peak) peak = cumulative;
    const dd = peak - cumulative;
    if (dd > maxDrawdown) maxDrawdown = dd;
  }

  const positiveDays = validReturns.filter((v) => v > 0).length;

  return {
    avgDailyReturn: mean,
    annualizedVol,
    maxDrawdown,
    positiveDaysPct: (positiveDays / n) * 100,
  };
}

/** Bucket returns into histogram bins. */
function bucketReturns(
  returns: { returnPct: number | null }[],
  binCount = 25,
): { bin: string; count: number; positive: boolean }[] {
  const validReturns = returns
    .map((r) => r.returnPct)
    .filter((v): v is number => v != null);
  if (validReturns.length === 0) return [];

  const min = Math.min(...validReturns);
  const max = Math.max(...validReturns);
  const range = max - min || 1;
  const binWidth = range / binCount;

  const buckets = new Map<number, number>();
  for (const r of validReturns) {
    const idx = Math.min(Math.floor((r - min) / binWidth), binCount - 1);
    buckets.set(idx, (buckets.get(idx) ?? 0) + 1);
  }

  return Array.from({ length: binCount }, (_, i) => {
    const low = min + i * binWidth;
    const high = low + binWidth;
    const mid = (low + high) / 2;
    return {
      bin: `${mid >= 0 ? '+' : ''}${mid.toFixed(1)}%`,
      count: buckets.get(i) ?? 0,
      positive: mid >= 0,
    };
  });
}

export function CommodityDetailPage() {
  const { ticker } = useParams<{ ticker: string }>();
  const navigate = useNavigate();
  const [interval, setInterval] = useState<CandleInterval>('1d');

  const start = intervalToStart(interval);

  const {
    data: ohlcv,
    isLoading: ohlcvLoading,
    isError: ohlcvError,
    refetch: ohlcvRefetch,
  } = useCommodityOHLCV(ticker ?? '', start);

  // Returns always fetch 1 year for statistics
  const returnsStart = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 1);
    return d.toISOString().slice(0, 10);
  }, []);

  const { data: returns, isLoading: returnsLoading } = useCommodityReturns(
    ticker ?? '',
    returnsStart,
  );

  // Seasonality data (10-year monthly averages)
  const { data: seasonalityRaw } = useCommoditySeasonality(ticker ?? '', 10);

  // Month names for chart
  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const currentMonth = new Date().getMonth();

  // Transform seasonality data for chart
  const seasonalityData = useMemo(() => {
    if (!seasonalityRaw || seasonalityRaw.length === 0) return [];
    return seasonalityRaw.map((d) => ({
      month: MONTH_NAMES[d.month - 1] ?? `M${d.month}`,
      average: d.avgClose,
      avgLow: d.minClose,
      avgHigh: d.maxClose,
      current: d.currentYearClose ?? undefined,
    }));
  }, [seasonalityRaw]);

  // Fetch data for spread calculations
  const { data: commodityLatest } = useCommodityLatest();
  const { data: brentWTISpread } = useBrentWTISpread('2024-01-01');

  // Determine which spreads are relevant for this commodity
  const ENERGY_TICKERS = ['CL=F', 'BZ=F', 'HO=F', 'RB=F', 'NG=F'];
  const GRAIN_TICKERS = ['ZS=F', 'ZM=F', 'ZL=F', 'ZC=F', 'ZW=F'];
  const PRECIOUS_METAL_TICKERS = ['GC=F', 'SI=F', 'PL=F', 'PA=F']; // Excludes copper
  const INDUSTRIAL_METAL_TICKERS = ['HG=F']; // Copper

  const isEnergy = ENERGY_TICKERS.includes(ticker ?? '');
  const isGrain = GRAIN_TICKERS.includes(ticker ?? '');
  const isPreciousMetal = PRECIOUS_METAL_TICKERS.includes(ticker ?? '');
  const isIndustrialMetal = INDUSTRIAL_METAL_TICKERS.includes(ticker ?? '');

  // Compute relevant spreads
  const spreads = useMemo(() => {
    const result: { name: string; current: number; average: number; trend?: number[] }[] = [];
    if (!commodityLatest) return result;

    if (isEnergy) {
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

      // Crack spread (3-2-1)
      const cl = commodityLatest.find((c) => c.ticker === 'CL=F');
      const rb = commodityLatest.find((c) => c.ticker === 'RB=F');
      const ho = commodityLatest.find((c) => c.ticker === 'HO=F');
      if (cl && rb && ho) {
        const crack = ((2 * rb.close + ho.close) * 42 - 3 * cl.close) / 3;
        result.push({ name: 'Crack Spread', current: crack, average: 25 });
      }
    }

    if (isGrain) {
      // Crush spread
      const soybeans = commodityLatest.find((c) => c.ticker === 'ZS=F');
      const meal = commodityLatest.find((c) => c.ticker === 'ZM=F');
      const oil = commodityLatest.find((c) => c.ticker === 'ZL=F');
      if (soybeans && meal && oil) {
        const crush = meal.close * 0.022 + oil.close * 0.11 - soybeans.close / 100;
        result.push({ name: 'Crush Spread', current: crush, average: 1.5 });
      }

      // Corn/Wheat ratio
      const corn = commodityLatest.find((c) => c.ticker === 'ZC=F');
      const wheat = commodityLatest.find((c) => c.ticker === 'ZW=F');
      if (corn && wheat && wheat.close > 0) {
        result.push({ name: 'Corn/Wheat', current: corn.close / wheat.close, average: 0.85 });
      }
    }

    if (isPreciousMetal) {
      // Gold/Silver ratio
      const gold = commodityLatest.find((c) => c.ticker === 'GC=F');
      const silver = commodityLatest.find((c) => c.ticker === 'SI=F');
      if (gold && silver && silver.close > 0) {
        result.push({ name: 'Gold/Silver', current: gold.close / silver.close, average: 80 });
      }

      // Platinum/Gold ratio
      const platinum = commodityLatest.find((c) => c.ticker === 'PL=F');
      if (platinum && gold && gold.close > 0) {
        result.push({ name: 'Platinum/Gold', current: platinum.close / gold.close, average: 0.55 });
      }
    }

    if (isIndustrialMetal) {
      // Copper/Gold ratio (inflation/growth indicator)
      const copper = commodityLatest.find((c) => c.ticker === 'HG=F');
      const gold = commodityLatest.find((c) => c.ticker === 'GC=F');
      if (copper && gold && gold.close > 0) {
        // Ratio in basis points (copper price / gold price * 1000)
        const ratio = (copper.close / gold.close) * 1000;
        result.push({ name: 'Copper/Gold (×1000)', current: ratio, average: 4.5 });
      }
    }

    return result;
  }, [commodityLatest, brentWTISpread, isEnergy, isGrain, isPreciousMetal, isIndustrialMetal]);

  const isLoading = ohlcvLoading || returnsLoading;
  const commodityName = ohlcv?.[0]?.name ?? ticker ?? 'Commodity';

  // Computed metrics — deduplicate OHLCV via Map keyed by date
  const metrics = useMemo(() => {
    if (!ohlcv || ohlcv.length === 0) return null;

    // Deduplicate by date (keep latest entry per date)
    const byDate = new Map<string, typeof ohlcv[0]>();
    for (const row of ohlcv) {
      byDate.set(row.date, row);
    }
    const deduped = Array.from(byDate.values()).sort((a, b) =>
      a.date.localeCompare(b.date),
    );

    const latest = deduped[deduped.length - 1]!;
    const closePrices = deduped.map((d) => d.close);
    const volumes = deduped.map((d) => d.volume);

    const latestReturn = returns?.at(-1);

    // 52-week window (~252 trading days)
    const prices52w = closePrices.slice(-252);
    const high52w = Math.max(...prices52w);
    const low52w = Math.min(...prices52w);

    // Average volume (last 20 days)
    const recentVolumes = volumes.slice(-20);
    const avgVolume =
      recentVolumes.reduce((s, v) => s + Number(v), 0) / recentVolumes.length;

    return {
      price: latest.close,
      dailyChange: latestReturn?.returnPct ?? null,
      high52w,
      low52w,
      avgVolume,
    };
  }, [ohlcv, returns]);

  const stats = useMemo(() => computeStats(returns ?? []), [returns]);
  const histogramData = useMemo(() => bucketReturns(returns ?? []), [returns]);

  if (ohlcvError) {
    return (
      <PageShell
        header={
          <div className="flex items-center gap-3 mb-6">
            <button
              onClick={() => navigate('/commodities')}
              className="text-text-muted hover:text-text-secondary transition-colors duration-150"
              aria-label="Back to commodities"
            >
              <ArrowLeft size={18} strokeWidth={1.8} />
            </button>
            <h1 className="font-mono text-[18px] font-semibold text-text-primary">
              {commodityName} · {ticker}
            </h1>
          </div>
        }
      >
        <ErrorState
          title="Commodity data unavailable"
          description="Failed to load chart data. Check your connection and try again."
          onRetry={ohlcvRefetch}
        />
      </PageShell>
    );
  }

  return (
    <PageShell
      header={
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={() => navigate('/commodities')}
            className="text-text-muted hover:text-text-secondary transition-colors duration-150"
            aria-label="Back to commodities"
          >
            <ArrowLeft size={18} strokeWidth={1.8} />
          </button>
          <h1 className="font-mono text-[18px] font-semibold text-text-primary">
            {commodityName}
          </h1>
          <span className="font-mono text-[13px] text-text-muted">{ticker}</span>
        </div>
      }
    >
      {/* Metric Cards */}
      <Section>
        <div className="grid grid-cols-5 gap-3">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20" />
            ))
          ) : (
            <>
              <MetricCard
                label="Price"
                value={metrics?.price != null ? `$${metrics.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
                size="lg"
              />
              <MetricCard
                label="52W High"
                value={metrics?.high52w != null ? `$${metrics.high52w.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
              />
              <MetricCard
                label="52W Low"
                value={metrics?.low52w != null ? `$${metrics.low52w.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
              />
              <MetricCard
                label="Avg Volume (20D)"
                value={
                  metrics?.avgVolume != null
                    ? formatCompact(metrics.avgVolume)
                    : '—'
                }
              />
              <MetricCard
                label="Daily Change"
                value={
                  metrics?.dailyChange != null
                    ? `${metrics.dailyChange >= 0 ? '+' : ''}${metrics.dailyChange.toFixed(2)}%`
                    : '—'
                }
                change={metrics?.dailyChange ?? undefined}
              />
            </>
          )}
        </div>
      </Section>

      {/* Seasonality + Spreads side by side */}
      {(seasonalityData.length > 0 || spreads.length > 0) && (
        <Section columns={2}>
          {seasonalityData.length > 0 ? (
            <SeasonalityChart
              data={seasonalityData}
              commodity={commodityName}
              currentMonth={currentMonth}
              height={200}
            />
          ) : (
            <div />
          )}
          {spreads.length > 0 ? (
            <div className="rounded-lg border border-border-subtle bg-surface-secondary p-2">
              <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2">
                Related Spreads
              </div>
              <SpreadMonitor spreads={spreads} className="grid-cols-1 lg:grid-cols-2" />
            </div>
          ) : (
            <div />
          )}
        </Section>
      )}

      {/* OHLCV Chart */}
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
          Candle Interval
        </div>
        <ToggleGroup
          type="single"
          value={interval}
          onValueChange={(v) => {
            if (v) setInterval(v as CandleInterval);
          }}
        >
          {INTERVALS.map((item) => (
            <ToggleGroupItem key={item.value} value={item.value}>
              {item.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {isLoading || !ohlcv || ohlcv.length === 0 ? (
        <ChartContainer height={320}>
          <Skeleton className="h-full w-full" />
        </ChartContainer>
      ) : (
        <CommodityCandlestick
          ticker={ticker ?? ''}
          data={aggregateBars(ohlcv, interval)}
          interval={interval as CommodityOHLCVInterval}
          height={320}
        />
      )}

      {/* Returns Analysis */}
      <Section columns={2}>
        {/* Histogram */}
        <ChartContainer title="DAILY RETURNS DISTRIBUTION · 1Y" height={200}>
          {isLoading || histogramData.length === 0 ? (
            <Skeleton className="h-full w-full" />
          ) : (
            <BarChart
              data={histogramData}
              dataKey="count"
              xKey="bin"
              height={200}
              barColors={histogramData.map((d) =>
                d.positive ? CHART_THEME.semantic.positive : CHART_THEME.semantic.negative,
              )}
            />
          )}
        </ChartContainer>

        {/* Stats Card */}
        <div className="rounded-lg border border-border-subtle bg-surface-secondary p-4">
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted mb-4">
            Returns Statistics
          </div>
          {isLoading || !stats ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <StatRow
                label="Avg Daily Return"
                value={`${stats.avgDailyReturn >= 0 ? '+' : ''}${stats.avgDailyReturn.toFixed(3)}%`}
                positive={stats.avgDailyReturn >= 0}
              />
              <StatRow
                label="Annualized Volatility"
                value={`${stats.annualizedVol.toFixed(1)}%`}
                color="amber"
              />
              <StatRow
                label="Max Drawdown"
                value={`-${stats.maxDrawdown.toFixed(1)}%`}
                color="red"
              />
              <StatRow
                label="Positive Days"
                value={`${stats.positiveDaysPct.toFixed(1)}%`}
                positive={stats.positiveDaysPct >= 50}
              />
            </div>
          )}
        </div>
      </Section>
    </PageShell>
  );
}

function StatRow({
  label,
  value,
  positive,
  color,
}: {
  label: string;
  value: string;
  positive?: boolean;
  color?: 'green' | 'red' | 'amber';
}) {
  // Explicit color takes precedence over positive boolean
  const getColor = (): string => {
    if (color === 'green') return CHART_THEME.semantic.positive;
    if (color === 'red') return CHART_THEME.semantic.negative;
    if (color === 'amber') return '#fbbf24'; // amber from design system
    if (positive === true) return CHART_THEME.semantic.positive;
    if (positive === false) return CHART_THEME.semantic.negative;
    return CHART_THEME.surface.textPrimary;
  };

  return (
    <div className="flex items-center justify-between py-1.5 border-b border-border-subtle last:border-b-0">
      <span className="text-[12px] text-text-secondary">{label}</span>
      <span
        className="font-mono text-[13px] font-medium"
        style={{ color: getColor() }}
      >
        {value}
      </span>
    </div>
  );
}

function formatCompact(v: number): string {
  // Handle potential scientific notation or very large numbers
  if (!Number.isFinite(v)) return '—';
  if (v >= 1_000_000_000) return `${(v / 1_000_000_000).toFixed(1)}B`;
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${Math.round(v / 1_000).toLocaleString()}K`;
  return v.toLocaleString();
}
