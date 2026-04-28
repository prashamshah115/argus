import { cn } from '@/lib/utils';
import { CHART_THEME } from '@/lib/chart-theme';

interface VolatilityItem {
  ticker: string;
  name: string;
  volatility: number; // as percentage (0-100+)
}

interface VolatilityBarsProps {
  data: VolatilityItem[];
  className?: string;
}

/**
 * Get bar color based on volatility level:
 * - >50% = red (high risk)
 * - 30-50% = amber (moderate risk)
 * - <30% = green (low risk)
 */
function getVolatilityColor(volatility: number): string {
  if (volatility > 50) return CHART_THEME.semantic.negative;
  if (volatility >= 30) return CHART_THEME.semantic.warning;
  return CHART_THEME.semantic.positive;
}

/**
 * VolatilityBars — horizontal bar chart showing volatility by commodity.
 * Sorted by volatility descending, color-coded by risk level.
 */
export function VolatilityBars({ data, className }: VolatilityBarsProps) {
  // Sort by volatility descending
  const sorted = [...data].sort((a, b) => b.volatility - a.volatility);
  
  // Find max for scaling (cap at 100 for display purposes)
  const maxVol = Math.max(...sorted.map((d) => d.volatility), 100);

  return (
    <div
      className={cn(
        'rounded-lg border border-border-subtle bg-surface-secondary p-3',
        className
      )}
    >
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-3">
        Volatility (30d Realized)
      </div>
      <div className="space-y-2">
        {sorted.map((item) => {
          const color = getVolatilityColor(item.volatility);
          const widthPercent = Math.min((item.volatility / maxVol) * 100, 100);
          
          return (
            <div key={item.ticker} className="group">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] font-semibold text-text-primary">
                    {item.ticker}
                  </span>
                  <span className="text-[11px] text-text-muted truncate max-w-[120px]">
                    {item.name}
                  </span>
                </div>
                <span
                  className="font-mono text-[11px] font-semibold"
                  style={{ color }}
                >
                  {item.volatility.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 rounded-sm bg-surface-tertiary overflow-hidden">
                <div
                  className="h-full rounded-sm transition-all duration-300 group-hover:opacity-80"
                  style={{
                    width: `${widthPercent}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <div className="text-[11px] text-text-muted py-4 text-center">No data</div>
        )}
      </div>
    </div>
  );
}
