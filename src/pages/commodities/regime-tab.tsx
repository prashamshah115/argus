import { TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { useCommodityRegime } from '@/hooks/use-commodity-regime';
import { CommodityRegimeSummary } from '@/components/commodities/commodity-regime-summary';
import { RealYieldGoldChart } from '@/components/commodities/real-yield-gold-chart';
import { MacroRatioCard } from '@/components/commodities/macro-ratio-card';
import { DollarSensitivityGrid } from '@/components/commodities/dollar-sensitivity-grid';

interface RegimeTabProps {
  active: boolean;
}

export function RegimeTab({ active }: RegimeTabProps) {
  // Lazy-fetch only when this tab becomes active. The hook caches via React
  // Query, so a one-time gate on `active` is enough — switching back later
  // serves cached data.
  const { data, isLoading, isError, refetch } = useCommodityRegime(active);

  return (
    <TabsContent value="regime">
      <div className="flex flex-col gap-3">
        {isError && (
          <ErrorState
            title="Regime data unavailable"
            description="Failed to load commodity regime signals. Yields, inflation expectations, or commodity OHLCV may be missing."
            onRetry={refetch}
          />
        )}

        {(isLoading || !data) && active && !isError && (
          <>
            <Skeleton className="h-[180px]" />
            <Skeleton className="h-[420px]" />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Skeleton className="h-[260px]" />
              <Skeleton className="h-[260px]" />
            </div>
            <Skeleton className="h-[320px]" />
          </>
        )}

        {data && (
          <>
            <CommodityRegimeSummary data={data} />
            <RealYieldGoldChart data={data.realYieldGold} />
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {data.ratios.map((r) => (
                <MacroRatioCard key={r.label} ratio={r} />
              ))}
            </div>
            <DollarSensitivityGrid rows={data.dollarSensitivity} />
          </>
        )}
      </div>
    </TabsContent>
  );
}
