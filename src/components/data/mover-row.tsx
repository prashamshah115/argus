import { cn } from '@/lib/utils';
import { formatCurrency, formatPercent, formatVolume } from '@dataplat/sdk';

interface MoverRowProps {
  rank: number;
  ticker: string;
  name?: string;
  price: number;
  changePct?: number;
  volume?: number;
  onClick?: () => void;
  className?: string;
}

export function MoverRow({
  rank,
  ticker,
  name,
  price,
  changePct,
  volume,
  onClick,
  className,
}: MoverRowProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'grid w-full items-center gap-1.5 rounded-md px-1.5 py-1.5',
        'bg-transparent border-none text-left cursor-pointer',
        'transition-colors duration-[100ms] hover:bg-surface-tertiary',
        volume
          ? 'grid-cols-[20px_50px_1fr_auto_auto]'
          : 'grid-cols-[20px_50px_1fr_auto_auto]',
        className,
      )}
    >
      <span className="font-mono text-[11px] font-medium text-text-muted text-center">
        {rank}
      </span>
      <span className="font-mono text-[13px] font-bold text-text-primary">
        {ticker}
      </span>
      <span className="text-[13px] text-text-muted truncate">
        {name?.slice(0, 18) ?? ''}
      </span>
      <span className="font-mono text-[13px] text-text-secondary text-right">
        {formatCurrency(price)}
      </span>
      {volume != null ? (
        <span className="font-mono text-[13px] font-semibold text-chart-7 text-right min-w-[58px]">
          {formatVolume(volume)}
        </span>
      ) : changePct != null ? (
        <span
          className={cn(
            'font-mono text-[13px] font-semibold text-right min-w-[58px]',
            changePct >= 0 ? 'text-positive' : 'text-negative',
          )}
        >
          {changePct >= 0 ? '+' : ''}
          {changePct.toFixed(2)}%
        </span>
      ) : null}
    </button>
  );
}
