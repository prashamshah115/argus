import { useState, useEffect } from 'react';
import { BarChart3 } from 'lucide-react';
import { formatCurrency, formatPercent, normalizeToBase100 } from '@dataplat/sdk';
import type { UniverseEntry } from '@dataplat/sdk';
import { searchTickers } from '@/lib/sdk';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { Card, CardTitle } from '@/components/ui/card';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { TickerPill } from '@/components/data/ticker-pill';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { useCompareData } from '@/hooks/use-compare-data';
import { CHART_COLORS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { Plus } from 'lucide-react';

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
  const [addInput, setAddInput] = useState('');
  const [suggestions, setSuggestions] = useState<UniverseEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const { data, isLoading } = useCompareData(tickers, period);

  useEffect(() => {
    if (addInput.length < 1) { setSuggestions([]); return; }
    const timeout = setTimeout(() => {
      searchTickers(addInput, 6).then((r) => {
        setSuggestions(r.filter((s) => !tickers.includes(s.ticker)));
        setShowSuggestions(true);
      });
    }, 150);
    return () => clearTimeout(timeout);
  }, [addInput, tickers]);

  function addTicker(t: string) {
    if (!tickers.includes(t) && tickers.length < 8) setTickers([...tickers, t]);
    setAddInput('');
    setShowSuggestions(false);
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
          <div className="relative">
            <div className="flex items-center gap-1 rounded-pill bg-surface-tertiary border border-border-default px-2.5 py-1">
              <Plus size={12} strokeWidth={1.8} className="text-text-muted" />
              <input
                placeholder="Add ticker"
                value={addInput}
                onChange={(e) => setAddInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if (e.key === 'Enter' && addInput.trim()) addTicker(addInput.trim()); }}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                className="bg-transparent border-none outline-none text-text-primary font-mono text-[13px] w-20 placeholder:text-text-muted placeholder:font-sans"
              />
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1 min-w-[200px] rounded-lg border border-border-default bg-surface-secondary z-50 overflow-hidden">
                {suggestions.map((s) => (
                  <button
                    key={s.ticker}
                    onMouseDown={() => addTicker(s.ticker)}
                    className="flex items-center gap-2 w-full px-2.5 py-1.5 text-left bg-transparent border-none cursor-pointer hover:bg-surface-tertiary transition-colors duration-[80ms]"
                  >
                    <span className="font-mono text-[13px] font-bold text-text-primary min-w-[45px]">{s.ticker}</span>
                    <span className="text-[13px] text-text-muted truncate">{s.name.slice(0, 25)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Performance Chart */}
      <ChartContainer title="INDEXED PERFORMANCE · BASE 100" height={400} isLoading={isLoading} isEmpty={chartData.length === 0}>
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
