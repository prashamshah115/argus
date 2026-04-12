
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { BarChart3, Activity, Layers, Grid3x3 } from 'lucide-react';
import { FullbleedShell } from '@/components/layout/fullbleed-shell';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { TickerSearchInput } from '@/components/data/ticker-search-input';
import { useOptionsAnalytics } from '@/hooks/use-options-analytics';
import { AnalyticsTab } from './analytics-tab';
import { FlowTab } from './flow-tab';
import { ChainTab } from './chain-tab';
import { SurfaceTab } from './surface-tab';

const DEFAULT_UNDERLYING = 'SPY';

const POPULAR_UNDERLYINGS = ['SPY', 'QQQ', 'IWM', 'AAPL', 'TSLA', 'NVDA', 'META', 'AMZN'];

export function OptionsPage() {
  const { underlying: paramUnderlying } = useParams<{ underlying: string }>();
  const underlying = paramUnderlying?.toUpperCase() ?? DEFAULT_UNDERLYING;
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') ?? 'analytics';

  function setTab(value: string) {
    setSearchParams(prev => {
      if (value === 'analytics') {
        prev.delete('tab');
      } else {
        prev.set('tab', value);
      }
      return prev;
    });
  }

  const { data, isLoading, isError, refetch } = useOptionsAnalytics(underlying);

  // With Promise.allSettled, data is always present (with nulls for failed queries)
  // Only show full error state if we have literally no data
  const hasSomeData = data != null;

  // Check which sections failed (null = that query failed)
  const failedCount = data
    ? [data.gauge, data.ivHistory, data.pcRatio, data.gex, data.termStructure, data.skew, data.oiWalls, data.ivSurface, data.hviv, data.unusual, data.volGtOI, data.expirations].filter(v => v == null || (Array.isArray(v) && v.length === 0)).length
    : 0;
  const hasPartialFailure = hasSomeData && failedCount > 0;

  const toolbar = (
    <>
      <div className="flex items-center gap-2.5 shrink-0">
        <TickerSearchInput
          onSelect={(ticker) => navigate(`/options/${ticker}`)}
          placeholder={underlying}
          className="[&_input]:!w-16 [&_input]:!font-mono [&_input]:!text-[18px] [&_input]:!font-bold [&_input]:!placeholder:text-text-primary [&_input]:!placeholder:font-mono [&_input]:!placeholder:font-bold [&>div]:!bg-transparent [&>div]:!border-transparent [&>div]:!px-0 [&>div]:!py-0 [&>div]:!rounded-none [&_.text-text-muted]:hidden"
        />
        {data?.price && (
          <span className="font-mono text-[16px] font-medium text-text-primary">${data.price.toFixed(2)}</span>
        )}
        <span className="text-[12px] text-text-muted">Options</span>
        <div className="flex gap-0.5 ml-1">
          {POPULAR_UNDERLYINGS.filter(t => t !== underlying).map((t) => (
            <button
              key={t}
              onClick={() => navigate(`/options/${t}`)}
              className="px-1.5 py-0.5 rounded-sm border-none bg-surface-tertiary font-mono text-[10px] font-semibold text-text-muted hover:text-text-secondary hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer"
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="ml-auto shrink-0">
        <TabsList>
          <TabsTrigger value="analytics"><BarChart3 size={13} strokeWidth={1.8} className="mr-1" />Analytics</TabsTrigger>
          <TabsTrigger value="flow"><Activity size={13} strokeWidth={1.8} className="mr-1" />Flow</TabsTrigger>
          <TabsTrigger value="chain"><Layers size={13} strokeWidth={1.8} className="mr-1" />Chain</TabsTrigger>
          <TabsTrigger value="surface"><Grid3x3 size={13} strokeWidth={1.8} className="mr-1" />Surface</TabsTrigger>
        </TabsList>
      </div>
    </>
  );

  return (
    <Tabs value={tab} onValueChange={setTab} className="h-full">
      <FullbleedShell toolbar={toolbar}>
        {!hasSomeData && isError ? (
          <div className="p-6">
            <ErrorState
              title="Options data unavailable"
              description="Could not load options analytics. Check your connection and try again."
              onRetry={refetch}
            />
          </div>
        ) : isLoading ? (
          <div className="p-4 flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-1.5">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-[220px]" />
              <Skeleton className="h-[220px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-[220px]" />
              <Skeleton className="h-[220px]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-[220px]" />
              <Skeleton className="h-[220px]" />
            </div>
          </div>
        ) : data ? (
          <>
            {hasPartialFailure && (
              <div className="px-4 pt-2">
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-surface-tertiary border border-border-subtle">
                  <span className="text-[11px] text-text-muted">⚠ Some data unavailable</span>
                  <button
                    onClick={() => void refetch()}
                    className="text-[11px] text-accent hover:text-accent-dim transition-colors duration-[120ms] cursor-pointer border-none bg-transparent"
                  >
                    Retry
                  </button>
                </div>
              </div>
            )}
            <TabsContent value="analytics" className="mt-0">
              <AnalyticsTab data={data} underlying={underlying} />
            </TabsContent>
            <TabsContent value="flow" className="mt-0">
              <FlowTab unusual={data.unusual} volGtOI={data.volGtOI} />
            </TabsContent>
            <TabsContent value="chain" className="mt-0">
              <ChainTab
                underlying={underlying}
                expirations={data.expirations}
                price={data.price}
              />
            </TabsContent>
            <TabsContent value="surface" className="mt-0">
              <SurfaceTab
                ivSurface={data.ivSurface}
                flowSurface={data.flowSurface}
                currentPrice={data.price}
              />
            </TabsContent>
          </>
        ) : null}
      </FullbleedShell>
    </Tabs>
  );
}
