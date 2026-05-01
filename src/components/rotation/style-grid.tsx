import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { heatColor } from '@/components/data/heat-cell';
import { MissingCell } from './missing-cell';
import { cn } from '@/lib/utils';
import {
  STYLE_FACTORS,
  ROTATION_WINDOWS,
  type WindowLabel,
  type RotationData,
  type StyleRatio,
} from '@/hooks/use-rotation-data';

interface StyleGridProps {
  data: RotationData;
}

function fmtPct(v: number): string {
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

function bgFromReturn(pct: number): string {
  const intensity = Math.min(Math.abs(pct) / 8, 1) * 0.55;
  return `color-mix(in srgb, ${heatColor(pct)} ${Math.round(intensity * 100)}%, transparent)`;
}

function StyleRatioGauge({ ratio }: { ratio: StyleRatio }) {
  const spread3m = ratio.spreads['3m'];
  const trend = ROTATION_WINDOWS.map((w) => ratio.spreads[w.label as WindowLabel] ?? 0);

  if (!ratio.available || spread3m == null) {
    return (
      <div className="rounded-md border border-dashed border-border-subtle bg-surface-primary/40 p-3 opacity-60">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          {ratio.label}
        </div>
        <div className="mt-1 font-mono text-[11px] text-text-secondary">
          {ratio.numerator} / {ratio.denominator}
        </div>
        <div className="mt-2 font-mono text-[20px] font-semibold leading-none text-text-muted">—</div>
      </div>
    );
  }

  const isFlat = Math.abs(spread3m) < 0.05;
  const color = isFlat
    ? 'var(--color-text-secondary)'
    : spread3m > 0
      ? 'var(--color-positive)'
      : 'var(--color-negative)';
  const ArrowIcon = isFlat ? Minus : spread3m > 0 ? ArrowUpRight : ArrowDownRight;

  // Map spread to a -1..+1 bar position. Clamp at ±15pp for axis range.
  const barPosition = Math.max(-1, Math.min(1, spread3m / 15));

  return (
    <div className="rounded-md border border-border-subtle bg-surface-primary p-3">
      <div className="flex items-center justify-between">
        <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          {ratio.label}
        </div>
        <ArrowIcon
          size={12}
          strokeWidth={2}
          className={cn(
            !isFlat && spread3m > 0 && 'text-positive',
            !isFlat && spread3m < 0 && 'text-negative',
            isFlat && 'text-text-muted',
          )}
        />
      </div>
      <div className="mt-1 font-mono text-[11px] text-text-secondary">
        {ratio.numerator} <span className="text-text-muted">/</span> {ratio.denominator}
        <span className="ml-1.5 text-[10px] text-text-muted">3m</span>
      </div>
      <div
        className="mt-2 font-mono text-[22px] font-semibold leading-none tabular-nums"
        style={{ color }}
      >
        {fmtPct(spread3m).replace('%', '')}
        <span className="ml-0.5 text-[11px] text-text-muted">pp</span>
      </div>

      {/* −15pp ··· 0 ··· +15pp scale */}
      <div className="mt-3 relative h-1 rounded-full bg-surface-tertiary">
        <div className="absolute inset-y-0 left-1/2 w-px bg-border-default/60" />
        <div
          className="absolute inset-y-0 rounded-full"
          style={{
            background: color,
            ...(barPosition >= 0
              ? { left: '50%', width: `${barPosition * 50}%` }
              : { right: '50%', width: `${Math.abs(barPosition) * 50}%` }),
          }}
        />
      </div>

      {/* Window history — small bars showing how the spread has evolved */}
      <div className="mt-2 grid grid-cols-5 gap-1">
        {ROTATION_WINDOWS.map((w, i) => {
          const v = ratio.spreads[w.label as WindowLabel];
          if (v == null) {
            return (
              <div key={w.label} className="text-center">
                <div className="h-3 rounded-sm border border-dashed border-border-subtle/60" />
                <div className="mt-0.5 text-[9px] uppercase tracking-wider text-text-muted">{w.label}</div>
              </div>
            );
          }
          const max = Math.max(...trend.map((t) => Math.abs(t)), 1);
          const h = Math.max(2, (Math.abs(v) / max) * 12);
          return (
            <div key={w.label} className="flex flex-col items-center justify-end">
              <div className="flex h-3 items-end">
                <div
                  className="w-full rounded-[2px]"
                  style={{
                    height: `${h}px`,
                    background: v >= 0 ? 'var(--color-positive)' : 'var(--color-negative)',
                  }}
                />
              </div>
              <div className="mt-0.5 text-[9px] uppercase tracking-wider text-text-muted">{w.label}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StyleDetailRow({ ticker, name, byTW, benchmark }: {
  ticker: string;
  name: string;
  byTW: Map<string, Map<WindowLabel, number>>;
  benchmark: Map<WindowLabel, number>;
}) {
  const returns = byTW.get(ticker);
  const r3 = returns?.get('3m');
  const benchmark3m = benchmark.get('3m');
  const excess3m = r3 != null && benchmark3m != null ? r3 - benchmark3m : null;

  return (
    <div className="flex items-center gap-3 rounded-md border border-border-subtle bg-surface-primary px-3 py-2">
      <div className="w-[72px] shrink-0">
        <div className="font-mono text-[12px] font-semibold text-text-primary">{ticker}</div>
        <div className="text-[9px] uppercase tracking-wider text-text-muted">{name}</div>
      </div>
      <div className="flex-1 grid grid-cols-5 gap-1">
        {ROTATION_WINDOWS.map((w) => {
          const r = returns?.get(w.label as WindowLabel);
          const b = benchmark.get(w.label as WindowLabel);
          if (r == null) {
            return (
              <div key={w.label} className="flex flex-col items-center">
                <MissingCell height={20} className="w-full" />
                <span className="mt-0.5 text-[9px] uppercase tracking-wider text-text-muted">{w.label}</span>
              </div>
            );
          }
          const excess = b != null ? r - b : r;
          return (
            <div key={w.label} className="flex flex-col items-center">
              <div
                className="flex h-5 w-full items-center justify-center rounded font-mono text-[10px] tabular-nums text-text-primary"
                style={{ background: bgFromReturn(excess) }}
                title={`${ticker} ${w.label}: ${fmtPct(r)} (excess ${fmtPct(excess)})`}
              >
                {excess >= 0 ? '+' : ''}
                {excess.toFixed(1)}
              </div>
              <span className="mt-0.5 text-[9px] uppercase tracking-wider text-text-muted">{w.label}</span>
            </div>
          );
        })}
      </div>
      {excess3m != null && (
        <div
          className="w-[58px] text-right font-mono text-[13px] font-semibold tabular-nums"
          style={{ color: excess3m >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}
        >
          {fmtPct(excess3m)}
        </div>
      )}
    </div>
  );
}

export function StyleGrid({ data }: StyleGridProps) {
  return (
    <Card>
      <div className="mb-3">
        <CardTitle>Style & Factor Rotation · vs SPY</CardTitle>
      </div>

      {/* Two ratio gauges — the canonical style story */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {data.styleRatios.map((r) => (
          <StyleRatioGauge key={r.label} ratio={r} />
        ))}
      </div>

      {/* Per-ticker detail rows */}
      <div className="mt-3 space-y-1.5">
        {STYLE_FACTORS.map((s) => (
          <StyleDetailRow
            key={s.ticker}
            ticker={s.ticker}
            name={s.name}
            byTW={data.byTickerWindow}
            benchmark={data.benchmarkReturns}
          />
        ))}
      </div>
    </Card>
  );
}
