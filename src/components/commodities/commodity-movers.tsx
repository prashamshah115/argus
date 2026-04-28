import { cn } from '@/lib/utils';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';

interface CommodityMover {
  ticker: string;
  name: string;
  change: number;
  trend?: number[];
}

interface CommodityMoversProps {
  gainers: CommodityMover[];
  losers: CommodityMover[];
  className?: string;
}

function MoverRow({ item }: { item: CommodityMover }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 px-2 rounded-md hover:bg-surface-hover transition-colors">
      <div className="flex-1 min-w-0">
        <div className="font-mono text-[13px] font-semibold text-text-primary">
          {item.ticker}
        </div>
        <div className="text-[11px] text-text-muted truncate">{item.name}</div>
      </div>
      <div className="flex items-center gap-2">
        {item.trend && item.trend.length >= 2 && (
          <Sparkline data={item.trend} width={48} height={20} />
        )}
        <ChangeBadge value={item.change} />
      </div>
    </div>
  );
}

/**
 * CommodityMovers — shows top gainers and losers side by side.
 * Two columns with green (gainers) and red (losers) semantic top borders.
 */
export function CommodityMovers({ gainers, losers, className }: CommodityMoversProps) {
  return (
    <div className={cn('grid grid-cols-1 md:grid-cols-2 gap-3', className)}>
      {/* Gainers column */}
      <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3 border-t-2 border-t-positive">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-positive mb-2">
          Top Gainers
        </div>
        <div className="divide-y divide-border-subtle">
          {gainers.map((item) => (
            <MoverRow key={item.ticker} item={item} />
          ))}
          {gainers.length === 0 && (
            <div className="text-[11px] text-text-muted py-4 text-center">No data</div>
          )}
        </div>
      </div>

      {/* Losers column */}
      <div className="rounded-lg border border-border-subtle bg-surface-secondary p-3 border-t-2 border-t-negative">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-negative mb-2">
          Top Losers
        </div>
        <div className="divide-y divide-border-subtle">
          {losers.map((item) => (
            <MoverRow key={item.ticker} item={item} />
          ))}
          {losers.length === 0 && (
            <div className="text-[11px] text-text-muted py-4 text-center">No data</div>
          )}
        </div>
      </div>
    </div>
  );
}
