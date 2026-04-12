import { PageShell } from '@/components/layout/page-shell';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { useDashboardData } from '@/hooks/use-dashboard-data';
import { MarketPulse } from './market-pulse';
import { MarketBreadth } from './market-breadth';
import { MoversSection } from './movers-section';
import { SectorMomentum } from './sector-momentum';
import { TreemapSection } from './treemap-section';
import { DerivativesStrip } from './derivatives-strip';
import { SignalsStrip } from './signals-strip';
import { WatchlistSection } from './watchlist-section';

export function DashboardPage() {
  const { data, isLoading, isError, refetch } = useDashboardData();

  if (isError) {
    return (
      <PageShell>
        <ErrorState
          title="Dashboard unavailable"
          description="Market data failed to load. Check your connection and try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  if (isLoading || !data) {
    return (
      <PageShell>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-20 w-full" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
        <Skeleton className="h-[420px] w-full" />
      </PageShell>
    );
  }

  return (
    <PageShell
      stickyHeader={
        <MarketPulse
          indexPrices={data.indexPrices}
          indexSparklines={data.indexSparklines}
          latestYield={data.latestYield}
          ivGauge={data.ivGauge}
        />
      }
    >
      {/* 1. Breadth + 52W Hi/Lo — instant market health read */}
      <MarketBreadth
        breadth={data.breadth}
        highLowCounts={data.highLowCounts}
      />

      {/* 2. Movers — what's moving right now (actionable) */}
      <MoversSection
        gainers={data.gainers}
        losers={data.losers}
        active={data.active}
      />

      {/* 3. Sectors + Momentum — where is money flowing */}
      <SectorMomentum sectors={data.sectors} momentum={data.momentum} />

      {/* 4. Treemap — full market picture (confirmation view) */}
      <TreemapSection data={data.treemap} />

      {/* 5. Derivatives — risk environment */}
      <DerivativesStrip
        ivGauge={data.ivGauge}
        pcRatio={data.pcRatio}
        gex={data.gex}
        spyPrice={data.spyPrice}
      />

      {/* 6. Insider buys + Upcoming dividends — edge signals */}
      <SignalsStrip
        insiderBuys={data.insiderBuys}
        upcomingDividends={data.upcomingDividends}
      />

      {/* 7. Watchlist — your stuff */}
      <WatchlistSection />
    </PageShell>
  );
}
