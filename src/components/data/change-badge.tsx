import { cn } from '@/lib/utils';
import { formatPercent } from '@dataplat/sdk';

interface ChangeBadgeProps {
  value: number;
  format?: 'percent' | 'number';
  className?: string;
}

export function ChangeBadge({ value, format = 'percent', className }: ChangeBadgeProps) {
  const isPositive = value >= 0;
  const arrow = isPositive ? '▲' : '▼';
  const formatted = format === 'percent' ? formatPercent(value) : value.toFixed(2);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-mono text-[11px] font-semibold rounded-sm px-1.5 py-0.5',
        isPositive ? 'text-positive bg-positive-dim' : 'text-negative bg-negative-dim',
        className,
      )}
    >
      {arrow} {formatted}
    </span>
  );
}
