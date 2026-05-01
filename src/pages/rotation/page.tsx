import { Compass } from 'lucide-react';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { useRotationData } from '@/hooks/use-rotation-data';
import { RegimeSummary } from '@/components/rotation/regime-summary';
import { RiskPulse } from '@/components/rotation/risk-pulse';
import { SectorHeatmap } from '@/components/rotation/sector-heatmap';
import { RelativeRotationGraph } from '@/components/rotation/relative-rotation-graph';
import { StyleGrid } from '@/components/rotation/style-grid';

export function RotationPage() {
  const { data, isLoading, isError, refetch } = useRotationData();

  if (isError) {
    return (
      <PageShell header={<PageHeader icon={<Compass size={18} strokeWidth={1.8} />} title="Rotation" />}>
        <ErrorState
          title="Rotation data unavailable"
          description="Failed to load rotation data. Check the connection and try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  if (isLoading || !data) {
    return (
      <PageShell header={<PageHeader icon={<Compass size={18} strokeWidth={1.8} />} title="Rotation" />}>
        <Skeleton className="h-[180px]" />
        <Skeleton className="h-[160px]" />
        <Skeleton className="h-[480px]" />
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[2fr_1fr]">
          <Skeleton className="h-[480px]" />
          <Skeleton className="h-[480px]" />
        </div>
      </PageShell>
    );
  }

  const totalCanonical = data.available.length + data.missing.length;

  return (
    <PageShell
      header={
        <PageHeader
          icon={<Compass size={18} strokeWidth={1.8} />}
          title="Equity Rotation"
          subtitle={`${data.available.length}/${totalCanonical} tickers · ${data.sectorRanks.length}/11 sectors`}
        />
      }
    >
      {/* 1. Regime synthesis — what's the picture in one glance */}
      <RegimeSummary data={data} />

      {/* 2. Cross-asset spreads */}
      <RiskPulse data={data} />

      {/* 3. Sector leaderboard */}
      <SectorHeatmap data={data} />

      {/* 4. RRG (2/3) + Style & Factor (1/3) */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RelativeRotationGraph data={data} height={460} />
        <StyleGrid data={data} />
      </div>

      {data.missing.length > 0 && (
        <div className="rounded-lg border border-dashed border-border-subtle bg-surface-secondary p-3">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Tickers not in <code className="font-mono">ohlcv_daily_mv</code>
          </div>
          <div className="flex flex-wrap gap-1.5 font-mono text-[11px] text-text-secondary">
            {data.missing.map((t) => (
              <span
                key={t}
                className="rounded-md border border-border-subtle bg-surface-primary px-2 py-0.5"
              >
                {t}
              </span>
            ))}
          </div>
          <div className="mt-2 text-[11px] text-text-muted">
            See <code className="font-mono">project-docs/ROTATION.md</code> for the canonical ticker list.
          </div>
        </div>
      )}
    </PageShell>
  );
}
