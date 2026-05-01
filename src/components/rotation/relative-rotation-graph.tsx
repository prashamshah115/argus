import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ReferenceLine,
  ReferenceArea,
  Tooltip,
  CartesianGrid,
  Cell,
  LabelList,
  ZAxis,
} from 'recharts';
import { Card, CardTitle } from '@/components/ui/card';
import { CHART_THEME } from '@/lib/chart-theme';
import { RECHARTS_THEME } from '@/lib/constants';
import type { RotationData } from '@/hooks/use-rotation-data';

interface RotationGraphProps {
  data: RotationData;
  height?: number;
}

function dotColor(rsRatio: number, rsMomentum: number): string {
  if (rsRatio > 0 && rsMomentum > 0) return CHART_THEME.semantic.positive;
  if (rsRatio < 0 && rsMomentum > 0) return CHART_THEME.semantic.warning;
  if (rsRatio < 0 && rsMomentum < 0) return CHART_THEME.semantic.negative;
  return CHART_THEME.surface.accent;
}

export function RelativeRotationGraph({ data, height = 380 }: RotationGraphProps) {
  const { points, missing } = data.rrg;

  const allVals = [
    ...points.map((p) => p.rsRatio),
    ...points.map((p) => p.rsMomentum),
  ];
  const extent = allVals.length > 0 ? Math.max(2, Math.ceil(Math.max(...allVals.map(Math.abs)))) : 2;

  // Z-axis controls dot radius from magnitude (distance from origin = conviction).
  // Recharts Scatter uses ZAxis "size" to drive the area; sqrt of magnitude makes
  // visual diameter scale linearly with magnitude.
  const sized = points.map((p) => ({ ...p, z: 60 + p.magnitude * 80 }));
  const maxZ = Math.max(140, ...sized.map((p) => p.z));

  return (
    <Card className="!p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <CardTitle>Relative Rotation Graph · sectors vs SPY</CardTitle>
        <span className="font-mono text-[10px] text-text-muted">
          x = 3m strength · y = 1m momentum · size = conviction
        </span>
      </div>

      {points.length === 0 ? (
        <div
          style={{ height }}
          className="flex flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border-subtle text-text-muted"
        >
          <div className="font-mono text-sm">RRG unavailable</div>
          <div className="text-[11px]">Backfill XL* sector ETFs to populate.</div>
        </div>
      ) : (
        <div className="relative" style={{ height }}>
          {/* Quadrant corner labels — absolutely positioned so they sit inside the chart */}
          <div className="pointer-events-none absolute inset-0 z-10">
            <span className="absolute right-3 top-3 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: CHART_THEME.semantic.positive, opacity: 0.6 }}>
              Leading
            </span>
            <span className="absolute left-3 top-3 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: CHART_THEME.semantic.warning, opacity: 0.6 }}>
              Improving
            </span>
            <span className="absolute left-3 bottom-9 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: CHART_THEME.semantic.negative, opacity: 0.6 }}>
              Lagging
            </span>
            <span className="absolute right-3 bottom-9 font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: CHART_THEME.surface.accent, opacity: 0.6 }}>
              Weakening
            </span>
          </div>

          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 24, right: 28, bottom: 28, left: 16 }}>
              <CartesianGrid
                stroke={RECHARTS_THEME.grid.stroke}
                strokeWidth={RECHARTS_THEME.grid.strokeWidth}
              />

              {/* Quadrant tinting */}
              <ReferenceArea x1={0} x2={extent} y1={0} y2={extent} fill={CHART_THEME.semantic.positive} fillOpacity={0.05} />
              <ReferenceArea x1={-extent} x2={0} y1={0} y2={extent} fill={CHART_THEME.semantic.warning} fillOpacity={0.05} />
              <ReferenceArea x1={-extent} x2={0} y1={-extent} y2={0} fill={CHART_THEME.semantic.negative} fillOpacity={0.05} />
              <ReferenceArea x1={0} x2={extent} y1={-extent} y2={0} fill={CHART_THEME.surface.accent} fillOpacity={0.05} />

              <XAxis
                type="number"
                dataKey="rsRatio"
                domain={[-extent, extent]}
                tick={RECHARTS_THEME.axis.tick}
                axisLine={{ stroke: CHART_THEME.surface.borderDefault }}
                tickLine={false}
                label={{
                  value: 'RS-Ratio (z-score)',
                  position: 'insideBottom',
                  offset: -14,
                  style: { fill: CHART_THEME.surface.textMuted, fontSize: 10, fontFamily: CHART_THEME.fonts.mono },
                }}
              />
              <YAxis
                type="number"
                dataKey="rsMomentum"
                domain={[-extent, extent]}
                tick={RECHARTS_THEME.axis.tick}
                axisLine={{ stroke: CHART_THEME.surface.borderDefault }}
                tickLine={false}
                label={{
                  value: 'RS-Momentum',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fill: CHART_THEME.surface.textMuted, fontSize: 10, fontFamily: CHART_THEME.fonts.mono },
                }}
              />
              <ZAxis type="number" dataKey="z" range={[60, maxZ]} />

              <ReferenceLine x={0} stroke={CHART_THEME.surface.borderDefault} strokeDasharray="3 3" />
              <ReferenceLine y={0} stroke={CHART_THEME.surface.borderDefault} strokeDasharray="3 3" />

              <Tooltip
                contentStyle={CHART_THEME.tooltip.contentStyle}
                labelStyle={CHART_THEME.tooltip.labelStyle}
                cursor={{ stroke: CHART_THEME.surface.accent, strokeWidth: 1, strokeDasharray: '3 3' }}
                formatter={(value, name) => {
                  const v = Number(value);
                  if (name === 'z') return [v.toFixed(0), 'conviction'];
                  return [v.toFixed(2), String(name)];
                }}
              />

              <Scatter data={sized} shape="circle" isAnimationActive={false}>
                {sized.map((p) => (
                  <Cell key={p.ticker} fill={dotColor(p.rsRatio, p.rsMomentum)} fillOpacity={0.85} stroke={dotColor(p.rsRatio, p.rsMomentum)} strokeWidth={1} />
                ))}
                <LabelList
                  dataKey="ticker"
                  position="right"
                  style={{ fill: CHART_THEME.surface.textPrimary, fontSize: 11, fontFamily: CHART_THEME.fonts.mono, fontWeight: 600 }}
                />
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Compact legend strip */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] text-text-muted">
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full" style={{ background: CHART_THEME.semantic.positive }} />
          Leading
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full" style={{ background: CHART_THEME.semantic.warning }} />
          Improving
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full" style={{ background: CHART_THEME.semantic.negative }} />
          Lagging
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block size-2 rounded-full" style={{ background: CHART_THEME.surface.accent }} />
          Weakening
        </span>
        <span className="ml-auto">{points.length}/11 sectors plotted</span>
      </div>

      {missing.length > 0 && (
        <div className="mt-2 font-mono text-[10px] text-text-muted">
          Not plotted: <span className="text-text-secondary">{missing.join(' · ')}</span>
        </div>
      )}
    </Card>
  );
}
