import { cn } from '@/lib/utils';
import { CHART_THEME } from '@/lib/chart-theme';

interface InventoryGaugeProps {
  commodity: string;
  current: number;
  min5y: number;
  max5y: number;
  avg5y: number;
  unit?: string;
  className?: string;
}

/**
 * InventoryGauge — horizontal gauge showing inventory position vs 5-year range.
 * Gray bar = full range (min to max)
 * Colored fill = current position
 * Below avg (bullish for price) = green, Above avg (bearish) = red
 * Shows percentile number
 */
export function InventoryGauge({
  commodity,
  current,
  min5y,
  max5y,
  avg5y,
  unit = 'mb',
  className,
}: InventoryGaugeProps) {
  const range = max5y - min5y;
  const percentile = range > 0 ? ((current - min5y) / range) * 100 : 50;
  const avgPosition = range > 0 ? ((avg5y - min5y) / range) * 100 : 50;
  
  // Below average = bullish (green), above = bearish (red)
  const isBullish = current < avg5y;
  const fillColor = isBullish ? CHART_THEME.semantic.positive : CHART_THEME.semantic.negative;

  return (
    <div
      className={cn(
        'rounded-lg border border-border-subtle bg-surface-secondary p-3',
        className
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          {commodity}
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="font-mono text-[14px] font-semibold"
            style={{ color: fillColor }}
          >
            {percentile.toFixed(0)}%
          </span>
          <span className="text-[10px] text-text-muted">percentile</span>
        </div>
      </div>

      {/* Gauge bar */}
      <div className="relative h-3 rounded-sm bg-surface-tertiary overflow-hidden">
        {/* Fill from left to current position */}
        <div
          className="absolute top-0 left-0 h-full rounded-sm transition-all duration-500"
          style={{
            width: `${Math.min(Math.max(percentile, 0), 100)}%`,
            backgroundColor: fillColor,
            opacity: 0.6,
          }}
        />
        
        {/* Average marker line */}
        <div
          className="absolute top-0 h-full w-0.5 bg-text-muted"
          style={{ left: `${avgPosition}%` }}
        />
        
        {/* Current position marker */}
        <div
          className="absolute top-[-2px] w-2 h-[calc(100%+4px)] rounded-sm"
          style={{
            left: `calc(${Math.min(Math.max(percentile, 0), 100)}% - 4px)`,
            backgroundColor: fillColor,
          }}
        />
      </div>

      {/* Labels */}
      <div className="flex items-center justify-between mt-2">
        <span className="font-mono text-[10px] text-text-muted">
          {min5y.toFixed(1)} {unit}
        </span>
        <div className="flex items-center gap-1">
          <span className="text-[9px] text-text-muted">Current:</span>
          <span className="font-mono text-[11px] font-semibold text-text-primary">
            {current.toFixed(1)} {unit}
          </span>
        </div>
        <span className="font-mono text-[10px] text-text-muted">
          {max5y.toFixed(1)} {unit}
        </span>
      </div>

      {/* Signal */}
      <div className="flex items-center justify-center gap-1.5 mt-2 pt-2 border-t border-border-subtle">
        <div
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: fillColor }}
        />
        <span
          className="text-[10px] font-semibold"
          style={{ color: fillColor }}
        >
          {isBullish ? 'Bullish (Below Avg)' : 'Bearish (Above Avg)'}
        </span>
      </div>
    </div>
  );
}
