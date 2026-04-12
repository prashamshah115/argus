import { cn } from '@/lib/utils';
import { SECTOR_COLORS } from '@/lib/constants';

interface SectorTagProps {
  sector: string;
  returnPct?: number;
  tickerCount?: number;
  className?: string;
}

export function SectorTag({ sector, returnPct, tickerCount, className }: SectorTagProps) {
  const sc = SECTOR_COLORS[sector] ?? SECTOR_COLORS['Other']!;

  return (
    <div
      className={cn(
        'rounded-lg border-l-[3px] p-3 transition-transform duration-[120ms] hover:-translate-y-px',
        className,
      )}
      style={{ background: sc.dim, borderLeftColor: sc.color }}
    >
      <div className="text-[12px] font-semibold tracking-[0.03em] text-text-secondary mb-1">
        {sector}
      </div>
      {returnPct != null && (
        <div
          className={cn(
            'font-mono text-[18px] font-semibold',
            returnPct >= 0 ? 'text-positive' : 'text-negative',
          )}
        >
          {returnPct >= 0 ? '+' : ''}
          {returnPct.toFixed(2)}%
        </div>
      )}
      {tickerCount != null && (
        <div className="font-mono text-[11px] text-text-muted mt-0.5">
          {tickerCount} tickers
        </div>
      )}
    </div>
  );
}
