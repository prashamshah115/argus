import { Card, CardTitle } from '@/components/ui/card';
import {
  COMMODITY_REGIME_GROUPS,
  type DollarSensitivityRow,
} from '@/hooks/use-commodity-regime';

interface DollarSensitivityGridProps {
  rows: DollarSensitivityRow[];
}

function corrColor(c: number): string {
  // Highly negative correlation = strong dollar sensitivity (commodity falls when DXY rises).
  // Show negative as red intensity, positive as warm intensity (decoupling).
  if (c <= -0.7) return 'var(--color-heat-neg-strong)';
  if (c <= -0.4) return 'var(--color-heat-neg)';
  if (c <= -0.15) return 'var(--color-heat-neg-light)';
  if (c < 0.15) return 'var(--color-heat-neutral)';
  if (c < 0.4) return 'var(--color-heat-pos-light)';
  if (c < 0.7) return 'var(--color-heat-pos)';
  return 'var(--color-heat-pos-strong)';
}

function corrLabel(c: number): string {
  if (c <= -0.7) return 'strong dollar drag';
  if (c <= -0.4) return 'dollar-driven';
  if (c <= -0.15) return 'mild dollar drag';
  if (c < 0.15) return 'decoupled';
  if (c < 0.4) return 'mildly co-moving';
  return 'co-moving';
}

export function DollarSensitivityGrid({ rows }: DollarSensitivityGridProps) {
  // Group rows by commodity bucket; sort within each by abs(correlation) descending
  const grouped: Record<string, DollarSensitivityRow[]> = {};
  for (const r of rows) {
    if (!grouped[r.group]) grouped[r.group] = [];
    grouped[r.group]!.push(r);
  }
  for (const k of Object.keys(grouped)) {
    grouped[k]!.sort((a, b) => a.correlation90d - b.correlation90d);
  }

  // Most & least dollar-sensitive snapshots
  const sortedAll = [...rows].sort((a, b) => a.correlation90d - b.correlation90d);
  const mostNegative = sortedAll[0];
  const leastNegative = sortedAll[sortedAll.length - 1];

  return (
    <Card>
      <div className="mb-3 flex items-baseline justify-between">
        <CardTitle>Dollar Sensitivity · 90d rolling correlation with DXY (UUP)</CardTitle>
        <span className="font-mono text-[10px] text-text-muted">
          negative = commodity falls when dollar rises
        </span>
      </div>

      {(mostNegative || leastNegative) && (
        <div className="mb-3 grid gap-2 sm:grid-cols-2">
          {mostNegative && (
            <div className="rounded-md border border-border-subtle bg-surface-primary p-2.5">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">
                most dollar-driven
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-[14px] font-semibold text-text-primary">{mostNegative.ticker}</span>
                  <span className="ml-2 text-[12px] text-text-secondary">{mostNegative.name}</span>
                </div>
                <span
                  className="font-mono text-[15px] font-semibold tabular-nums"
                  style={{ color: corrColor(mostNegative.correlation90d) }}
                >
                  {mostNegative.correlation90d.toFixed(2)}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-text-muted">
                {corrLabel(mostNegative.correlation90d)}
              </div>
            </div>
          )}
          {leastNegative && (
            <div className="rounded-md border border-border-subtle bg-surface-primary p-2.5">
              <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">
                most decoupled
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <div>
                  <span className="font-mono text-[14px] font-semibold text-text-primary">{leastNegative.ticker}</span>
                  <span className="ml-2 text-[12px] text-text-secondary">{leastNegative.name}</span>
                </div>
                <span
                  className="font-mono text-[15px] font-semibold tabular-nums"
                  style={{ color: corrColor(leastNegative.correlation90d) }}
                >
                  {leastNegative.correlation90d >= 0 ? '+' : ''}
                  {leastNegative.correlation90d.toFixed(2)}
                </span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-text-muted">
                {corrLabel(leastNegative.correlation90d)}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="space-y-3">
        {Object.keys(COMMODITY_REGIME_GROUPS).map((group) => {
          const groupRows = grouped[group] ?? [];
          if (groupRows.length === 0) return null;
          return (
            <div key={group}>
              <div className="mb-1.5 flex items-center gap-2">
                <span className="inline-block h-px w-4 bg-border-subtle" />
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                  {group}
                </span>
                <span className="inline-block h-px flex-1 bg-border-subtle" />
              </div>
              <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 md:grid-cols-3">
                {groupRows.map((r) => {
                  const intensity = Math.min(Math.abs(r.correlation90d), 1) * 0.55 + 0.05;
                  return (
                    <div
                      key={r.ticker}
                      className="flex items-center gap-2 rounded-md border border-border-subtle px-2.5 py-1.5"
                      style={{
                        background: `color-mix(in srgb, ${corrColor(r.correlation90d)} ${Math.round(intensity * 100)}%, transparent)`,
                      }}
                      title={`${r.name} · 90d corr with DXY: ${r.correlation90d.toFixed(3)} · ${corrLabel(r.correlation90d)}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="font-mono text-[11px] font-semibold text-text-primary">{r.ticker}</div>
                        <div className="truncate text-[10px] text-text-secondary">{r.name}</div>
                      </div>
                      <span
                        className="font-mono text-[13px] font-semibold tabular-nums"
                        style={{
                          color: r.correlation90d <= -0.4
                            ? 'var(--color-negative)'
                            : r.correlation90d >= 0.4
                              ? 'var(--color-positive)'
                              : 'var(--color-text-primary)',
                        }}
                      >
                        {r.correlation90d >= 0 ? '+' : ''}
                        {r.correlation90d.toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
