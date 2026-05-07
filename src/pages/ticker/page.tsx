import { useState } from 'react';
import { useParams } from 'react-router-dom';
import type { OHLCVInterval } from '@dataplat/sdk';
import { formatCurrency } from '@dataplat/sdk';
import { FullbleedShell } from '@/components/layout/fullbleed-shell';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { useTickerOHLCV, useTickerInfo } from '@/hooks/use-ticker-data';
import { ChangeBadge } from '@/components/data/change-badge';
import { ChartTab } from './chart-tab';
import { CompanyTab } from './company-tab';

const INTERVALS: { label: string; value: OHLCVInterval }[] = [
  { label: '1m',  value: '1m' },
  { label: '5m',  value: '5m' },
  { label: '15m', value: '15m' },
  { label: '1H',  value: '1h' },
  { label: '1D',  value: '1d' },
  { label: '1W',  value: '1w' },
  { label: '1M',  value: '1mo' },
  { label: '3M',  value: '3mo' },
  { label: '1Y',  value: '1y' },
  { label: '5Y',  value: '5y' },
  { label: 'Max', value: 'max' },
];

export function TickerPage() {
  const { ticker } = useParams<{ ticker: string }>();
  const [tab, setTab] = useState('company');
  const [interval, setInterval] = useState<OHLCVInterval>('1d');

  const { data: bars = [], isLoading, isError, refetch } = useTickerOHLCV(ticker, interval);
  const { data: info } = useTickerInfo(ticker);

  const lastBar = bars.at(-1);
  const prevBar = bars.at(-2);
  const changePct = lastBar && prevBar && prevBar.close > 0
    ? ((lastBar.close - prevBar.close) / prevBar.close) * 100
    : 0;

  const toolbar = (
    <>
      {/* Left: ticker + price */}
      <div className="flex items-baseline gap-2.5 shrink-0">
        <span className="font-mono text-[16px] font-bold text-text-primary tracking-[0.03em]">
          {ticker}
        </span>
        <span className="font-mono text-[16px] font-semibold text-text-primary">
          {lastBar ? formatCurrency(lastBar.close) : '—'}
        </span>
        {lastBar && <ChangeBadge value={changePct} />}
        <span className="text-[12px] text-text-muted truncate max-w-[200px]">
          {info?.name?.slice(0, 30) ?? ''}
        </span>
      </div>

      {/* Center: intervals (chart tab only) */}
      {tab === 'chart' && (
        <div className="flex items-center gap-2 ml-auto">
          <ToggleGroup type="single" value={interval} onValueChange={(v) => v && setInterval(v as OHLCVInterval)}>
            {INTERVALS.map((item) => (
              <ToggleGroupItem key={item.value} value={item.value}>
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      )}

      {/* Right: tabs */}
      <div className="ml-auto shrink-0">
        <TabsList>
          <TabsTrigger value="chart">Chart</TabsTrigger>
          <TabsTrigger value="company">Company</TabsTrigger>
        </TabsList>
      </div>
    </>
  );

  return (
    <Tabs value={tab} onValueChange={setTab} className="h-full">
      <FullbleedShell toolbar={toolbar}>
        {isError ? (
          <div className="p-6">
            <ErrorState
              title="Chart unavailable"
              description="Could not load price data. Check your connection and try again."
              onRetry={refetch}
            />
          </div>
        ) : isLoading ? (
          <div className="p-6">
            <Skeleton className="h-[400px] w-full" />
          </div>
        ) : (
          <>
            <TabsContent value="chart" className="h-full mt-0">
              <ChartTab ticker={ticker} bars={bars} interval={interval} />
            </TabsContent>
            <TabsContent value="company" className="h-full mt-0">
              <CompanyTab ticker={ticker} />
            </TabsContent>
          </>
        )}
      </FullbleedShell>
    </Tabs>
  );
}
