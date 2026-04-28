import { cn } from '@/lib/utils';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';

interface SpreadData {
  name: string;
  current: number;
  average: number;
  trend?: number[];
}

interface SpreadMonitorProps {
  spreads: SpreadData[];
  className?: string;
}

function SpreadCard({ spread }: { spread: SpreadData }) {
  const vsAvg = spread.average !== 0
    ? ((spread.current - spread.average) / Math.abs(spread.average)) * 100
    : 0;

  return (
    <div className="rounded-lg border border-border-subtle bg-surface-secondary p-2 hover:border-border-default transition-colors">
      <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted mb-2">
        {spread.name}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-[18px] font-semibold text-text-primary leading-none">
            {spread.current.toFixed(2)}
          </span>
          <ChangeBadge value={vsAvg} format="percent" />
        </div>
        {spread.trend && spread.trend.length >= 2 && (
          <Sparkline data={spread.trend} width={56} height={22} />
        )}
      </div>
      <div className="mt-1.5 text-[10px] text-text-muted font-mono">
        Avg: {spread.average.toFixed(2)}
      </div>
    </div>
  );
}

/**
 * SpreadMonitor — grid of spread cards showing commodity spreads.
 * Each card shows: name, current value, % vs avg, mini sparkline.
 * Default spreads: Crack, Crush, Brent-WTI, Gold/Silver
 */
export function SpreadMonitor({ spreads, className }: SpreadMonitorProps) {
  return (
    <div className={cn('grid grid-cols-2 lg:grid-cols-4 gap-2', className)}>
      {spreads.map((spread) => (
        <SpreadCard key={spread.name} spread={spread} />
      ))}
      {spreads.length === 0 && (
        <div className="col-span-4 text-[11px] text-text-muted py-4 text-center">
          No spread data
        </div>
      )}
    </div>
  );
}

/**
 * Default spread configurations for convenience
 */
export const DEFAULT_SPREADS = [
  { name: 'Crack Spread', key: 'crack' },
  { name: 'Crush Spread', key: 'crush' },
  { name: 'Brent-WTI', key: 'brent_wti' },
  { name: 'Gold/Silver', key: 'gold_silver' },
] as const;
