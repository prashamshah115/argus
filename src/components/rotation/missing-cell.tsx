import { cn } from '@/lib/utils';

interface MissingCellProps {
  ticker?: string;
  reason?: string;
  className?: string;
  height?: number;
}

const STRIPES =
  'repeating-linear-gradient(45deg, transparent 0 4px, rgba(255,255,255,0.04) 4px 5px)';

export function MissingCell({ ticker, reason, className, height }: MissingCellProps) {
  const tooltip = ticker
    ? `${ticker} not in ohlcv_daily_mv${reason ? ` — ${reason}` : ''}`
    : (reason ?? 'no data');

  return (
    <div
      title={tooltip}
      className={cn(
        'flex items-center justify-center rounded-md border border-dashed border-border-subtle text-text-muted font-mono text-[11px]',
        className,
      )}
      style={{
        backgroundImage: STRIPES,
        height,
      }}
    >
      —
    </div>
  );
}
