import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { RotationData } from '@/hooks/use-rotation-data';

interface RiskPulseProps {
  data: RotationData;
}

export function RiskPulse({ data }: RiskPulseProps) {
  const { ratios } = data.riskPulse;

  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between">
        <CardTitle>Cross-Asset Pulse · 3-month spreads</CardTitle>
        <span className="font-mono text-[10px] text-text-muted">
          arrow ↗ = ratio currently aligns with risk-on signal
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-5">
        {ratios.map((r) => {
          if (!r.available) {
            return (
              <div
                key={r.label}
                className="flex flex-col rounded-md border border-dashed border-border-subtle bg-surface-primary/40 p-3 opacity-60"
                title={`Needs ${r.numerator} and ${r.denominator} in ohlcv_daily_mv`}
              >
                <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  {r.label}
                </div>
                <div className="mt-1 font-mono text-[11px] text-text-secondary">
                  {r.numerator} / {r.denominator}
                </div>
                <div className="mt-2 font-mono text-[20px] font-semibold leading-none text-text-muted">—</div>
              </div>
            );
          }

          const spread = r.spread ?? 0;
          // Arrow direction is purely sign of the spread.
          // Color ties to the *interpretation* — risk-on positive ratios tint
          // green when spread > 0; risk-off ratios (e.g. GLD/SPY) tint green
          // when spread < 0 (because gold weakening = risk-on).
          const aligned = (r.interpretation === 'risk-on' ? 1 : -1) * spread > 0;
          const isFlat = Math.abs(spread) < 0.05;
          const valueColor = isFlat
            ? 'var(--color-text-secondary)'
            : aligned
              ? 'var(--color-positive)'
              : 'var(--color-negative)';
          const arrow = isFlat ? Minus : spread > 0 ? ArrowUpRight : ArrowDownRight;
          const ArrowIcon = arrow;

          return (
            <div
              key={r.label}
              className="group flex flex-col rounded-md border border-border-subtle bg-surface-primary p-3 transition-colors hover:border-border-default"
              title={`${r.numerator} 3m excess ${r.spread?.toFixed(2)}pp vs ${r.denominator} · ${r.interpretation === 'risk-on' ? 'positive = risk-on' : 'negative = risk-on'}`}
            >
              <div className="flex items-center justify-between">
                <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                  {r.label}
                </div>
                <ArrowIcon
                  size={12}
                  strokeWidth={2}
                  className={cn(
                    aligned && !isFlat && 'text-positive',
                    !aligned && !isFlat && 'text-negative',
                    isFlat && 'text-text-muted',
                  )}
                />
              </div>
              <div className="mt-1 font-mono text-[11px] text-text-secondary">
                {r.numerator} <span className="text-text-muted">/</span> {r.denominator}
              </div>
              <div
                className="mt-2 font-mono text-[22px] font-semibold leading-none tabular-nums"
                style={{ color: valueColor }}
              >
                {spread >= 0 ? '+' : ''}
                {spread.toFixed(2)}
                <span className="ml-0.5 text-[11px] text-text-muted">pp</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
