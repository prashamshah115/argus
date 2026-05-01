import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';
import { Card, CardTitle } from '@/components/ui/card';
import { CHART_THEME } from '@/lib/chart-theme';
import { RECHARTS_THEME } from '@/lib/constants';
import type { MacroRatio } from '@/hooks/use-commodity-regime';

interface MacroRatioCardProps {
  ratio: MacroRatio;
}

function zColor(z: number): string {
  if (z >= 1) return 'var(--color-heat-pos-strong)';
  if (z >= 0.25) return 'var(--color-heat-pos)';
  if (z > -0.25) return 'var(--color-heat-neutral)';
  if (z > -1) return 'var(--color-heat-neg)';
  return 'var(--color-heat-neg-strong)';
}

export function MacroRatioCard({ ratio }: MacroRatioCardProps) {
  const sparkData = ratio.series.slice(-252); // last year
  const lineColor = ratio.zScore >= 0 ? CHART_THEME.semantic.positive : CHART_THEME.semantic.negative;
  const fillId = `ratio-fill-${ratio.numerator.replace(/[^a-z0-9]/gi, '')}-${ratio.denominator.replace(/[^a-z0-9]/gi, '')}`;
  const yPad = sparkData.length > 0
    ? (Math.max(...sparkData.map((p) => p.value)) - Math.min(...sparkData.map((p) => p.value))) * 0.1
    : 0;
  const yMin = sparkData.length > 0 ? Math.min(...sparkData.map((p) => p.value)) - yPad : 0;
  const yMax = sparkData.length > 0 ? Math.max(...sparkData.map((p) => p.value)) + yPad : 1;

  // Z-score bar maps -3..+3 to 0..100% with center at 50%
  const z = Math.max(-3, Math.min(3, ratio.zScore));
  const zPos = ((z + 3) / 6) * 100;

  return (
    <Card>
      <div className="mb-1.5 flex items-baseline justify-between">
        <CardTitle>{ratio.label}</CardTitle>
        <span className="font-mono text-[10px] text-text-muted">
          {ratio.numeratorName} / {ratio.denominatorName}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {/* Latest value */}
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">latest</div>
          <div className="mt-0.5 font-mono text-[22px] font-semibold leading-none tabular-nums text-text-primary">
            {ratio.latest >= 100 ? ratio.latest.toFixed(1) : ratio.latest.toFixed(2)}
          </div>
          <div className="mt-1 font-mono text-[10px]" style={{ color: ratio.pctVsMean >= 0 ? 'var(--color-positive)' : 'var(--color-negative)' }}>
            {ratio.pctVsMean >= 0 ? '+' : ''}{ratio.pctVsMean.toFixed(1)}% vs 1y mean
          </div>
        </div>

        {/* Z-score */}
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">z-score (1y)</div>
          <div
            className="mt-0.5 font-mono text-[22px] font-semibold leading-none tabular-nums"
            style={{ color: zColor(ratio.zScore) }}
          >
            {ratio.zScore >= 0 ? '+' : ''}{ratio.zScore.toFixed(2)}σ
          </div>
          <div className="relative mt-2 h-1.5 rounded-full bg-surface-tertiary">
            <div className="absolute inset-y-0 left-1/2 w-px bg-border-default/60" />
            {/* tick marks at ±1, ±2 */}
            {[1, 2].map((t) => (
              <span key={t}>
                <span className="absolute inset-y-0 w-px bg-border-subtle" style={{ left: `${((t + 3) / 6) * 100}%` }} />
                <span className="absolute inset-y-0 w-px bg-border-subtle" style={{ left: `${((-t + 3) / 6) * 100}%` }} />
              </span>
            ))}
            <div
              className="absolute size-2.5 rounded-full border-2 border-surface-primary"
              style={{ left: `${zPos}%`, top: '-2px', transform: 'translateX(-50%)', background: zColor(ratio.zScore) }}
            />
          </div>
        </div>

        {/* Regime label */}
        <div>
          <div className="text-[9px] font-semibold uppercase tracking-wider text-text-muted">regime</div>
          <div className="mt-0.5 font-mono text-[12px] leading-tight" style={{ color: zColor(ratio.zScore) }}>
            {ratio.interpretation}
          </div>
        </div>
      </div>

      {/* Mini chart */}
      <div className="mt-3" style={{ height: 100 }}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={sparkData} margin={{ top: 4, right: 4, bottom: 4, left: 0 }}>
            <defs>
              <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={lineColor} stopOpacity={0.25} />
                <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="date" tick={false} axisLine={false} tickLine={false} />
            <YAxis domain={[yMin, yMax]} tick={RECHARTS_THEME.axis.tick} axisLine={false} tickLine={false} width={36} tickFormatter={(v: number) => v.toFixed(2)} />
            <Tooltip
              contentStyle={CHART_THEME.tooltip.contentStyle}
              labelStyle={CHART_THEME.tooltip.labelStyle}
              cursor={CHART_THEME.cursor.line}
              formatter={(value) => [Number(value).toFixed(3), ratio.label]}
            />
            <ReferenceLine
              y={ratio.latest - (ratio.latest * ratio.pctVsMean) / 100}
              stroke={CHART_THEME.surface.borderDefault}
              strokeDasharray="3 3"
              label={{
                value: '1y mean',
                position: 'insideTopRight',
                style: { fill: CHART_THEME.surface.textMuted, fontSize: 9, fontFamily: CHART_THEME.fonts.mono },
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={lineColor}
              strokeWidth={1.5}
              fill={`url(#${fillId})`}
              dot={false}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
