import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { CommodityRegimeData } from '@/hooks/use-commodity-regime';

interface CommodityRegimeSummaryProps {
  data: CommodityRegimeData;
}

interface Signal {
  label: string;
  detail: string;
  direction: 'up' | 'down' | 'flat';
  color: string;
}

function regimeLabel(data: CommodityRegimeData): { label: string; color: string; description: string } {
  const copperGold = data.ratios.find((r) => r.numerator === 'HG=F');
  const lumberGold = data.ratios.find((r) => r.numerator === 'LBS=F');
  const cgZ = copperGold?.zScore ?? 0;
  const lgZ = lumberGold?.zScore ?? 0;
  const ryDir = data.realYieldDirection30d ?? 0;

  // Composite risk: ratios > 0 = pro-growth; real yields rising = headwind for commodities
  const proGrowth = (cgZ + lgZ) / 2 - ryDir / 50; // 50bps move ≈ one z-score
  if (proGrowth > 0.6) return {
    label: 'Pro-Growth Regime',
    color: 'var(--color-heat-pos-strong)',
    description: 'Industrial leadership · gold/duration second-fiddle',
  };
  if (proGrowth > 0.15) return {
    label: 'Mild Growth Bias',
    color: 'var(--color-heat-pos)',
    description: 'Cyclicals firming · regime supportive of risk',
  };
  if (proGrowth > -0.15) return {
    label: 'Neutral · Mixed Signals',
    color: 'var(--color-heat-neutral)',
    description: 'No dominant macro impulse · range-bound positioning',
  };
  if (proGrowth > -0.6) return {
    label: 'Defensive Bias',
    color: 'var(--color-heat-neg)',
    description: 'Gold leadership · cyclicals losing ground',
  };
  return {
    label: 'Risk-Off Regime',
    color: 'var(--color-heat-neg-strong)',
    description: 'Strong defensive bid · growth signals broken',
  };
}

function signals(data: CommodityRegimeData): Signal[] {
  const out: Signal[] = [];

  // Real yield trajectory
  if (data.realYieldDirection30d != null) {
    const bps = data.realYieldDirection30d;
    const direction = bps > 5 ? 'up' : bps < -5 ? 'down' : 'flat';
    out.push({
      label: 'Real 10Y',
      detail: `${bps >= 0 ? '+' : ''}${bps.toFixed(0)}bps · 30d`,
      direction,
      color:
        direction === 'up'
          ? 'var(--color-negative)' // rising real yields = headwind
          : direction === 'down'
            ? 'var(--color-positive)'
            : 'var(--color-text-secondary)',
    });
  }

  // Copper/gold
  const cg = data.ratios.find((r) => r.numerator === 'HG=F');
  if (cg) {
    const direction = cg.zScore > 0.25 ? 'up' : cg.zScore < -0.25 ? 'down' : 'flat';
    out.push({
      label: 'Cu / Au',
      detail: `${cg.zScore >= 0 ? '+' : ''}${cg.zScore.toFixed(2)}σ`,
      direction,
      color:
        direction === 'up'
          ? 'var(--color-positive)'
          : direction === 'down'
            ? 'var(--color-negative)'
            : 'var(--color-text-secondary)',
    });
  }

  // Lumber/gold
  const lg = data.ratios.find((r) => r.numerator === 'LBS=F');
  if (lg) {
    const direction = lg.zScore > 0.25 ? 'up' : lg.zScore < -0.25 ? 'down' : 'flat';
    out.push({
      label: 'Lbs / Au',
      detail: `${lg.zScore >= 0 ? '+' : ''}${lg.zScore.toFixed(2)}σ`,
      direction,
      color:
        direction === 'up'
          ? 'var(--color-positive)'
          : direction === 'down'
            ? 'var(--color-negative)'
            : 'var(--color-text-secondary)',
    });
  }

  // Dollar pressure (avg correlation with UUP across Energy + Metals)
  const energyMetals = data.dollarSensitivity.filter((r) => r.group === 'Energy' || r.group === 'Metals');
  if (energyMetals.length > 0) {
    const avg = energyMetals.reduce((a, b) => a + b.correlation90d, 0) / energyMetals.length;
    const direction = avg < -0.4 ? 'down' : avg > -0.15 ? 'up' : 'flat';
    out.push({
      label: 'Dollar drag',
      detail: `${avg.toFixed(2)} avg corr`,
      direction,
      color:
        direction === 'down'
          ? 'var(--color-negative)' // strong negative correlation = strong dollar headwind
          : direction === 'up'
            ? 'var(--color-positive)' // decoupled or co-moving
            : 'var(--color-text-secondary)',
    });
  }

  return out;
}

function ArrowFor({ direction }: { direction: Signal['direction'] }) {
  if (direction === 'up') return <ArrowUp size={11} strokeWidth={2} />;
  if (direction === 'down') return <ArrowDown size={11} strokeWidth={2} />;
  return <Minus size={11} strokeWidth={2} />;
}

export function CommodityRegimeSummary({ data }: CommodityRegimeSummaryProps) {
  const regime = regimeLabel(data);
  const sigs = signals(data);

  return (
    <Card className="!p-0 overflow-hidden">
      <div className="grid gap-px bg-border-subtle lg:grid-cols-[minmax(280px,360px)_1fr]">
        {/* Regime label + composite assessment */}
        <div className="bg-surface-secondary p-4">
          <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Macro Regime
          </div>
          <div
            className="mt-2 font-display text-[24px] font-semibold leading-tight"
            style={{ color: regime.color }}
          >
            {regime.label}
          </div>
          <div className="mt-1 font-mono text-[11px] text-text-secondary">
            {regime.description}
          </div>

          {/* Macro context */}
          <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border-subtle pt-3">
            <Stat label="Real 10Y" value={data.latestRealYield != null ? `${data.latestRealYield.toFixed(2)}%` : '—'} />
            <Stat label="Nominal 10Y" value={data.latestNominal10Y != null ? `${data.latestNominal10Y.toFixed(2)}%` : '—'} />
            <Stat label="5Y inflation" value={data.latest5YInflation != null ? `${data.latest5YInflation.toFixed(2)}%` : '—'} />
          </div>
        </div>

        {/* Signal strip */}
        <div className="bg-surface-secondary p-4">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
            Signal board
          </div>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {sigs.map((s) => (
              <div
                key={s.label}
                className="rounded-md border border-border-subtle bg-surface-primary p-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">
                    {s.label}
                  </span>
                  <span style={{ color: s.color }}>
                    <ArrowFor direction={s.direction} />
                  </span>
                </div>
                <div
                  className="mt-1.5 font-mono text-[14px] font-semibold leading-none tabular-nums"
                  style={{ color: s.color }}
                >
                  {s.detail}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3 font-mono text-[10px] leading-relaxed text-text-muted">
            <strong className="text-text-secondary">How to read:</strong> Cu/Au ↑ + Lbs/Au ↑ = pro-cyclical; real yields ↓ = supportive of gold + duration; dollar drag ↘ (more negative) = energy/metals constrained by stronger dollar.
          </div>
        </div>
      </div>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">{label}</div>
      <div className="mt-0.5 font-mono text-[14px] font-semibold tabular-nums text-text-primary">{value}</div>
    </div>
  );
}
