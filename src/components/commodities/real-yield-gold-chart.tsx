import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Card, CardTitle } from '@/components/ui/card';
import { CHART_THEME } from '@/lib/chart-theme';
import { RECHARTS_THEME } from '@/lib/constants';
import type { RealYieldGoldPoint } from '@/hooks/use-commodity-regime';

interface RealYieldGoldChartProps {
  data: RealYieldGoldPoint[];
  height?: number;
}

export function RealYieldGoldChart({ data, height = 320 }: RealYieldGoldChartProps) {
  if (data.length === 0) {
    return (
      <Card>
        <CardTitle>Real 10Y Yield vs Gold</CardTitle>
        <div
          className="mt-3 flex items-center justify-center rounded-lg border border-dashed border-border-subtle text-text-muted"
          style={{ height }}
        >
          No overlap between yield curve, inflation expectations, and gold series
        </div>
      </Card>
    );
  }

  // Reduce density for rendering — we don't need every daily point on a 5y chart
  const stride = Math.max(1, Math.floor(data.length / 600));
  const sampled = data.filter((_, i) => i % stride === 0);

  const latest = data[data.length - 1]!;
  const yearAgo = data.length > 252 ? data[data.length - 253]! : data[0]!;
  const ryDelta = latest.realYield - yearAgo.realYield;
  const goldDelta = ((latest.goldClose - yearAgo.goldClose) / yearAgo.goldClose) * 100;

  return (
    <Card>
      <div className="mb-2 flex items-baseline justify-between">
        <CardTitle>Real 10Y Yield vs Gold · canonical inverse</CardTitle>
        <span className="font-mono text-[10px] text-text-muted">
          5-year window · last point {latest.date}
        </span>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <RegimeStat
          label="Real 10Y"
          value={`${latest.realYield >= 0 ? '+' : ''}${latest.realYield.toFixed(2)}%`}
          delta={`${ryDelta >= 0 ? '+' : ''}${(ryDelta * 100).toFixed(0)}bps YoY`}
          deltaColor={ryDelta < 0 ? 'var(--color-positive)' : 'var(--color-negative)'}
          color={CHART_THEME.surface.accent}
        />
        <RegimeStat
          label="Gold"
          value={`$${latest.goldClose.toFixed(0)}`}
          delta={`${goldDelta >= 0 ? '+' : ''}${goldDelta.toFixed(1)}% YoY`}
          deltaColor={goldDelta >= 0 ? 'var(--color-positive)' : 'var(--color-negative)'}
          color={CHART_THEME.semantic.warning}
        />
        <RegimeStat
          label="Decoupling check"
          value={
            ryDelta < 0 && goldDelta > 0
              ? 'Aligned'
              : ryDelta > 0 && goldDelta < 0
                ? 'Aligned'
                : 'Decoupled'
          }
          delta="Real yields ↓ + gold ↑ = aligned"
          deltaColor="var(--color-text-muted)"
          color={
            (ryDelta < 0 && goldDelta > 0) || (ryDelta > 0 && goldDelta < 0)
              ? 'var(--color-positive)'
              : 'var(--color-warning)'
          }
        />
      </div>

      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={sampled} margin={{ top: 8, right: 8, bottom: 8, left: 0 }}>
          <CartesianGrid
            stroke={RECHARTS_THEME.grid.stroke}
            strokeWidth={RECHARTS_THEME.grid.strokeWidth}
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tick={RECHARTS_THEME.axis.tick}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: string) => v.slice(0, 7)}
            interval="preserveStartEnd"
            minTickGap={50}
          />
          <YAxis
            yAxisId="left"
            reversed
            domain={['auto', 'auto']}
            tick={{ ...RECHARTS_THEME.axis.tick, fill: CHART_THEME.surface.accent }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `${v.toFixed(1)}%`}
            width={48}
            label={{
              value: 'Real 10Y (inverted)',
              angle: -90,
              position: 'insideLeft',
              style: { fill: CHART_THEME.surface.accent, fontSize: 10, fontFamily: CHART_THEME.fonts.mono },
            }}
          />
          <YAxis
            yAxisId="right"
            orientation="right"
            domain={['auto', 'auto']}
            tick={{ ...RECHARTS_THEME.axis.tick, fill: CHART_THEME.semantic.warning }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => `$${v.toFixed(0)}`}
            width={52}
            label={{
              value: 'Gold (USD)',
              angle: -90,
              position: 'insideRight',
              style: { fill: CHART_THEME.semantic.warning, fontSize: 10, fontFamily: CHART_THEME.fonts.mono },
            }}
          />
          <Tooltip
            contentStyle={CHART_THEME.tooltip.contentStyle}
            labelStyle={CHART_THEME.tooltip.labelStyle}
            cursor={CHART_THEME.cursor.line}
            formatter={(value, name) => {
              const v = Number(value);
              if (name === 'realYield') return [`${v.toFixed(2)}%`, 'Real 10Y'];
              if (name === 'goldClose') return [`$${v.toFixed(0)}`, 'Gold'];
              return [String(value), String(name)];
            }}
          />
          <Legend wrapperStyle={{ fontSize: 10, fontFamily: CHART_THEME.fonts.mono }} iconType="line" />
          <Line
            yAxisId="left"
            type="monotone"
            dataKey="realYield"
            stroke={CHART_THEME.surface.accent}
            strokeWidth={1.6}
            dot={false}
            name="Real 10Y (inv)"
          />
          <Line
            yAxisId="right"
            type="monotone"
            dataKey="goldClose"
            stroke={CHART_THEME.semantic.warning}
            strokeWidth={1.6}
            dot={false}
            name="Gold"
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="mt-2 font-mono text-[10px] leading-relaxed text-text-muted">
        Real 10Y axis is <span className="text-accent">inverted</span> so the lines should track when the
        relationship is intact. Divergence between the lines = the macro story breaking down (positioning,
        dollar regime, or geopolitical premium pricing in).
      </div>
    </Card>
  );
}

function RegimeStat({
  label,
  value,
  delta,
  deltaColor,
  color,
}: {
  label: string;
  value: string;
  delta: string;
  deltaColor: string;
  color: string;
}) {
  return (
    <div className="rounded-md border border-border-subtle bg-surface-primary p-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted">{label}</div>
      <div className="mt-1 font-mono text-[18px] font-semibold leading-none tabular-nums" style={{ color }}>
        {value}
      </div>
      <div className="mt-1 font-mono text-[10px]" style={{ color: deltaColor }}>
        {delta}
      </div>
    </div>
  );
}
