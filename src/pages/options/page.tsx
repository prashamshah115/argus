import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { BarChart3, Activity, Layers } from 'lucide-react';
import { FullbleedShell } from '@/components/layout/fullbleed-shell';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useOptionsAnalytics } from '@/hooks/use-options-analytics';
import { AnalyticsTab } from './analytics-tab';
import { FlowTab } from './flow-tab';
import { ChainTab } from './chain-tab';

const DEFAULT_UNDERLYING = 'SPY';

export function OptionsPage() {
  const { underlying: paramUnderlying } = useParams<{ underlying: string }>();
  const underlying = paramUnderlying?.toUpperCase() ?? DEFAULT_UNDERLYING;
  const [tab, setTab] = useState('analytics');

  const { data, isLoading } = useOptionsAnalytics(underlying);

  const toolbar = (
    <>
      <div className="flex items-baseline gap-2.5 shrink-0">
        <span className="font-mono text-[18px] font-bold text-text-primary">{underlying}</span>
        {data?.price && (
          <span className="font-mono text-[16px] font-medium text-chart-7">${data.price.toFixed(2)}</span>
        )}
        <span className="text-[12px] text-text-muted">Options</span>
      </div>
      <div className="ml-auto shrink-0">
        <TabsList>
          <TabsTrigger value="analytics"><BarChart3 size={13} strokeWidth={1.8} className="mr-1" />Analytics</TabsTrigger>
          <TabsTrigger value="flow"><Activity size={13} strokeWidth={1.8} className="mr-1" />Flow</TabsTrigger>
          <TabsTrigger value="chain"><Layers size={13} strokeWidth={1.8} className="mr-1" />Chain</TabsTrigger>
        </TabsList>
      </div>
    </>
  );

  return (
    <Tabs value={tab} onValueChange={setTab} className="h-full">
      <FullbleedShell toolbar={toolbar}>
        {isLoading || !data ? (
          <div className="p-6 flex flex-col gap-3">
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}
            </div>
            <Skeleton className="h-[260px]" />
            <div className="grid grid-cols-2 gap-3">
              <Skeleton className="h-[220px]" />
              <Skeleton className="h-[220px]" />
            </div>
          </div>
        ) : (
          <>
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
          </>
        )}
      </FullbleedShell>
    </Tabs>
  );
}
