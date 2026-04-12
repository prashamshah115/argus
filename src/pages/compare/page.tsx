import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatCurrency, formatPercent, normalizeToBase100 } from '@dataplat/sdk';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { Card, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { TickerPill } from '@/components/data/ticker-pill';
import { TickerSearchInput } from '@/components/data/ticker-search-input';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { useCompareData } from '@/hooks/use-compare-data';
import { CHART_COLORS } from '@/lib/constants';
import { cn } from '@/lib/utils';


const PERIODS = [
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: '6M', days: 180 },
  { label: 'YTD', days: 365 },
  { label: '1Y', days: 365 },
];

export function ComparePage() {
  const [tickers, setTickers] = useState(['AAPL', 'MSFT', 'NVDA', 'GOOGL']);
  const [period, setPeriod] = useState(180);
  const { data, isLoading, isError, refetch } = useCompareData(tickers, period);

  function addTicker(t: string) {
    if (!tickers.includes(t) && tickers.length < 8) setTickers([...tickers, t]);
  }

  // Build normalized chart data
  const chartData: Record<string, unknown>[] = [];
  if (data?.chartData) {
    const allDates = new Set<string>();
    const normalizedSeries: Record<string, { time: string; close: number }[]> = {};

    for (const t of tickers) {
      const bars = data.chartData[t];
      if (bars && bars.length > 1) {
        const normed = normalizeToBase100(bars);
        normalizedSeries[t] = normed.map((b) => ({ time: b.time.slice(0, 10), close: b.close }));
        for (const b of normed) allDates.add(b.time.slice(0, 10));
      }
    }

    const sortedDates = [...allDates].sort();
    for (const date of sortedDates) {
      const point: Record<string, unknown> = { date };
      for (const t of tickers) {
        const bar = normalizedSeries[t]?.find((b) => b.time === date);
        if (bar) point[t] = bar.close;
      }
      chartData.push(point);
    }
  }

  return (
    <PageShell
      header={
        <PageHeader icon={<BarChart3 size={18} strokeWidth={1.8} />} title="Compare">
          <ToggleGroup type="single" value={String(period)} onValueChange={(v) => v && setPeriod(Number(v))}>
            {PERIODS.map((p) => (
              <ToggleGroupItem key={p.label} value={String(p.days)}>{p.label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </PageHeader>
      }
    >
      {/* Ticker bar */}
      <div className="flex items-center gap-2 flex-wrap">
        {tickers.map((t, i) => (
          <TickerPill
            key={t}
            ticker={t}
            color={CHART_COLORS[i % CHART_COLORS.length]}
            onRemove={() => setTickers(tickers.filter((x) => x !== t))}
          />
        ))}
        {tickers.length < 8 && (
          <TickerSearchInput
            onSelect={addTicker}
            excludeTickers={tickers}
            placeholder="Add ticker"
            dropdownAlign="left"
          />
        )}
      </div>

      {/* Performance Chart */}
      {isError ? (
        <ErrorState
          title="Comparison unavailable"
          description="Could not load price data for these tickers. Try again."
          onRetry={refetch}
        />
      ) : null}
      <ChartContainer title="INDEXED PERFORMANCE · BASE 100" height={400} isLoading={isLoading && !isError} isEmpty={chartData.length === 0 && !isError}>
        <LineChart
          data={chartData}
          series={tickers.map((t, i) => ({
            dataKey: t,
            label: t,
            color: CHART_COLORS[i % CHART_COLORS.length],
          }))}
          xKey="date"
          height={400}
          showLegend
        />
      </ChartContainer>

      {/* Returns Table */}
      {data?.prices && data.prices.length > 0 && (
        <Card>
          <CardTitle>LATEST PRICES</CardTitle>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {['', 'Ticker', 'Price', 'Change', 'Volume'].map((h) => (
                  <th key={h} className={cn(
                    'px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-text-muted border-b border-border-default text-left',
                    (h === 'Price' || h === 'Change' || h === 'Volume') && 'text-right',
                  )}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.prices.map((p, i) => (
                <tr key={p.ticker} className="hover:bg-white/[0.02] transition-colors duration-[80ms]">
                  <td className="px-2.5 py-2 border-b border-border-subtle">
                    <span className="inline-block h-2 w-2 rounded-xs" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  </td>
                  <td className="px-2.5 py-2 border-b border-border-subtle font-mono font-bold text-text-primary">{p.ticker}</td>
                  <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-right">{formatCurrency(p.close)}</td>
                  <td className={cn('px-2.5 py-2 border-b border-border-subtle font-mono text-right', p.changePct >= 0 ? 'text-positive' : 'text-negative')}>
                    {formatPercent(p.changePct)}
                  </td>
                  <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-right text-text-muted">
                    {(p.volume / 1e6).toFixed(1)}M
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </PageShell>
  );
}
