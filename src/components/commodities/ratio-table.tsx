import { cn } from '@/lib/utils';
import { CHART_THEME } from '@/lib/chart-theme';

interface RatioData {
  pair: string;
  current: number;
  avg2y: number;
  zScore: number;
}

interface RatioTableProps {
  data: RatioData[];
  className?: string;
}

type SignalType = 'cheap' | 'rich' | 'neutral';

function getSignal(zScore: number): SignalType {
  if (zScore < -1.5) return 'cheap';
  if (zScore > 1.5) return 'rich';
  return 'neutral';
}

function SignalBadge({ signal }: { signal: SignalType }) {
  const config = {
    cheap: {
      color: CHART_THEME.semantic.positive,
      bg: 'bg-positive-dim',
      label: 'Cheap',
    },
    rich: {
      color: CHART_THEME.semantic.negative,
      bg: 'bg-negative-dim',
      label: 'Rich',
    },
    neutral: {
      color: CHART_THEME.surface.textMuted,
      bg: 'bg-surface-tertiary',
      label: 'Neutral',
    },
  }[signal];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10px] font-semibold',
        config.bg
      )}
      style={{ color: config.color }}
    >
      <span
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: config.color }}
      />
      {config.label}
    </span>
  );
}

/**
 * RatioTable — table of commodity ratios with z-score signals.
 * Columns: Pair, Current, 2Y Avg, Z-Score, Signal
 * Signal: green "Cheap" (z < -1.5), red "Rich" (z > 1.5), gray "Neutral"
 */
export function RatioTable({ data, className }: RatioTableProps) {
  return (
    <div
      className={cn(
        'rounded-lg border border-border-subtle bg-surface-secondary overflow-hidden',
        className
      )}
    >
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border-subtle bg-surface-tertiary">
            <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
              Pair
            </th>
            <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted text-right">
              Current
            </th>
            <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted text-right">
              2Y Avg
            </th>
            <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted text-right">
              Z-Score
            </th>
            <th className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted text-center">
              Signal
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => {
            const signal = getSignal(row.zScore);
            const zColor =
              row.zScore > 1.5
                ? CHART_THEME.semantic.negative
                : row.zScore < -1.5
                ? CHART_THEME.semantic.positive
                : CHART_THEME.surface.textSecondary;

            return (
              <tr
                key={row.pair}
                className="border-b border-border-subtle last:border-b-0 hover:bg-surface-hover transition-colors"
              >
                <td className="px-3 py-2.5 font-mono text-[12px] font-semibold text-text-primary">
                  {row.pair}
                </td>
                <td className="px-3 py-2.5 font-mono text-[12px] text-text-primary text-right">
                  {row.current.toFixed(2)}
                </td>
                <td className="px-3 py-2.5 font-mono text-[12px] text-text-muted text-right">
                  {row.avg2y.toFixed(2)}
                </td>
                <td
                  className="px-3 py-2.5 font-mono text-[12px] font-semibold text-right"
                  style={{ color: zColor }}
                >
                  {row.zScore > 0 ? '+' : ''}{row.zScore.toFixed(2)}
                </td>
                <td className="px-3 py-2.5 text-center">
                  <SignalBadge signal={signal} />
                </td>
              </tr>
            );
          })}
          {data.length === 0 && (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-[11px] text-text-muted">
                No ratio data
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
