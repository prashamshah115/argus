import { ArrowDownRight, ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import type { RotationData, SectorRank, WindowLabel } from '@/hooks/use-rotation-data';

interface RegimeSummaryProps {
  data: RotationData;
}

function scoreColor(score: number | null): string {
  if (score == null) return 'var(--color-text-muted)';
  if (score >= 0.5) return 'var(--color-heat-pos-strong)';
  if (score >= 0.15) return 'var(--color-heat-pos)';
  if (score > -0.15) return 'var(--color-heat-neutral)';
  if (score > -0.5) return 'var(--color-heat-neg)';
  return 'var(--color-heat-neg-strong)';
}

function scoreLabel(score: number | null): string {
  if (score == null) return 'no signal';
  if (score >= 0.5) return 'strongly risk-on';
  if (score >= 0.15) return 'risk-on';
  if (score > -0.15) return 'neutral';
  if (score > -0.5) return 'risk-off';
  return 'strongly risk-off';
}

function fmtPct(v: number | null | undefined): string {
  if (v == null) return '—';
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(2)}%`;
}

function SectorPill({ rank, color, suffix }: { rank: SectorRank; color: 'pos' | 'neg' | 'warn' | 'accent'; suffix?: string }) {
  const colorVar = {
    pos: 'var(--color-positive)',
    neg: 'var(--color-negative)',
    warn: 'var(--color-warning)',
    accent: 'var(--color-accent)',
  }[color];
  return (
    <div className="flex items-baseline gap-2 rounded-md border border-border-subtle bg-surface-primary px-2.5 py-1.5">
      <span className="font-mono text-[12px] font-semibold text-text-primary">{rank.ticker}</span>
      <span className="truncate text-[10px] text-text-muted">{rank.name}</span>
      <span
        className="ml-auto font-mono text-[12px] font-semibold tabular-nums"
        style={{ color: colorVar }}
      >
        {fmtPct(rank.avgExcess)}
        {suffix && <span className="ml-0.5 text-[9px] opacity-70">{suffix}</span>}
      </span>
    </div>
  );
}

export function RegimeSummary({ data }: RegimeSummaryProps) {
  const { score } = data.riskPulse;
  const benchmark = data.benchmarkReturns;
  const barPosition = score == null ? 50 : ((score + 1) / 2) * 100;
  const color = scoreColor(score);

  // SPY context strip — the absolute return reference users want to scan
  const SPY_WINDOWS: WindowLabel[] = ['1w', '1m', '3m', '6m', '1y'];

  return (
    <Card className="!p-0 overflow-hidden">
      <div className="grid gap-px bg-border-subtle lg:grid-cols-[minmax(280px,360px)_1fr]">
        {/* ── Composite gauge (dominant left tile) ─────────────────────── */}
        <div className="bg-surface-secondary p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
              Regime
            </span>
            <span className="font-mono text-[10px] text-text-muted">
              {data.riskPulse.ratios.filter((r) => r.available).length}/{data.riskPulse.ratios.length} live
            </span>
          </div>

          <div className="mt-2 flex items-baseline gap-3">
            <span
              className="font-mono text-[44px] font-semibold leading-none tabular-nums"
              style={{ color }}
            >
              {score == null ? '—' : (score >= 0 ? '+' : '') + score.toFixed(2)}
            </span>
            <span
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em]"
              style={{ color }}
            >
              {scoreLabel(score)}
            </span>
          </div>

          {/* -1 → 1 scale with tick marks */}
          <div className="mt-3">
            <div className="relative h-1.5 rounded-full bg-surface-tertiary">
              <div className="absolute inset-y-0 left-0 right-1/2 rounded-l-full bg-negative/15" />
              <div className="absolute inset-y-0 left-1/2 right-0 rounded-r-full bg-positive/15" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-border-default" style={{ transform: 'translateX(-0.5px)' }} />
              {/* tick marks at -0.5, +0.5 */}
              <div className="absolute inset-y-0 left-1/4 w-px bg-border-default/60" />
              <div className="absolute inset-y-0 left-3/4 w-px bg-border-default/60" />
              {/* indicator dot */}
              <div
                className="absolute size-3.5 rounded-full border-2 border-surface-secondary shadow"
                style={{
                  left: `${barPosition}%`,
                  top: '-4px',
                  transform: 'translateX(-50%)',
                  background: color,
                }}
              />
            </div>
            <div className="mt-1.5 flex justify-between font-mono text-[9px] uppercase tracking-wider text-text-muted">
              <span>−1.0</span>
              <span>risk-off</span>
              <span>0</span>
              <span>risk-on</span>
              <span>+1.0</span>
            </div>
          </div>
        </div>

        {/* ── SPY context + leader/laggard + rotation callouts ──────────── */}
        <div className="bg-surface-secondary p-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            {/* SPY benchmark strip */}
            <div>
              <div className="mb-2 flex items-baseline gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                  S&P 500 · benchmark
                </span>
                <span className="font-mono text-[10px] text-text-muted">absolute return</span>
              </div>
              <div className="grid grid-cols-5 gap-1">
                {SPY_WINDOWS.map((w) => {
                  const v = benchmark.get(w);
                  return (
                    <div
                      key={w}
                      className="rounded-md border border-border-subtle bg-surface-primary px-1.5 py-1.5 text-center"
                    >
                      <div className="text-[9px] uppercase tracking-wider text-text-muted">{w}</div>
                      <div
                        className="mt-0.5 font-mono text-[12px] font-semibold tabular-nums"
                        style={{
                          color:
                            v == null
                              ? 'var(--color-text-muted)'
                              : v >= 0
                                ? 'var(--color-positive)'
                                : 'var(--color-negative)',
                        }}
                      >
                        {v == null ? '—' : `${v >= 0 ? '+' : ''}${v.toFixed(1)}%`}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Leader / laggard */}
            <div>
              <div className="mb-2 flex items-baseline gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                  Leadership
                </span>
                <span className="font-mono text-[10px] text-text-muted">avg excess across windows</span>
              </div>
              <div className="grid gap-1">
                {data.leader && (
                  <div className="flex items-center gap-2">
                    <TrendingUp size={12} strokeWidth={1.8} className="shrink-0 text-positive" />
                    <div className="flex-1">
                      <SectorPill rank={data.leader} color="pos" suffix="avg" />
                    </div>
                  </div>
                )}
                {data.laggard && (
                  <div className="flex items-center gap-2">
                    <TrendingDown size={12} strokeWidth={1.8} className="shrink-0 text-negative" />
                    <div className="flex-1">
                      <SectorPill rank={data.laggard} color="neg" suffix="avg" />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Rotation callouts */}
          {(data.rotatingIn.length > 0 || data.rotatingOut.length > 0) && (
            <div className="mt-3 grid gap-2 border-t border-border-subtle pt-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <ArrowUpRight size={11} strokeWidth={1.8} className="text-positive" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                    Rotating in
                  </span>
                </div>
                {data.rotatingIn.length === 0 ? (
                  <span className="font-mono text-[11px] text-text-muted">— no clear improvers</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {data.rotatingIn.map((s) => (
                      <span
                        key={s.ticker}
                        className="rounded-sm border border-positive/40 bg-positive/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-positive"
                        title={`${s.name} · 1m excess > 3m excess`}
                      >
                        {s.ticker}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <ArrowDownRight size={11} strokeWidth={1.8} className="text-negative" />
                  <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-text-muted">
                    Rotating out
                  </span>
                </div>
                {data.rotatingOut.length === 0 ? (
                  <span className="font-mono text-[11px] text-text-muted">— no clear weakeners</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {data.rotatingOut.map((s) => (
                      <span
                        key={s.ticker}
                        className="rounded-sm border border-negative/40 bg-negative/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-negative"
                        title={`${s.name} · 1m excess < 3m excess`}
                      >
                        {s.ticker}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
