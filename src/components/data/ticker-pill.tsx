import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TickerPillProps {
  ticker: string;
  color?: string;
  onRemove?: () => void;
  onClick?: () => void;
  className?: string;
}

export function TickerPill({ ticker, color, onRemove, onClick, className }: TickerPillProps) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border bg-surface-secondary px-2.5 py-1',
        className,
      )}
      style={color ? { borderColor: color } : { borderColor: 'var(--color-border-default)' }}
    >
      {color && (
        <span
          className="h-2 w-2 shrink-0 rounded-xs"
          style={{ background: color }}
        />
      )}
      <span
        className={cn(
          'font-mono text-[13px] font-bold text-text-primary',
          onClick && 'cursor-pointer hover:text-accent transition-colors duration-[120ms]',
        )}
        onClick={onClick}
      >
        {ticker}
      </span>
      {onRemove && (
        <button
          onClick={onRemove}
          aria-label={`Remove ${ticker}`}
          className="flex p-0 text-text-muted hover:text-negative transition-colors duration-[120ms] cursor-pointer"
        >
          <X size={12} strokeWidth={1.8} />
        </button>
      )}
    </div>
  );
}
