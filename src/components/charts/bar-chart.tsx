import {
  ResponsiveContainer,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  Legend,
} from 'recharts';
import { RECHARTS_THEME, CHART_COLORS } from '@/lib/constants';

interface BarChartProps {
  data: Record<string, unknown>[];
  dataKey: string;
  xKey: string;
  height: number;
  /** Color each bar by value thresholds */
  thresholds?: { high: number; low: number };
  /** Single color for all bars */
  color?: string;
  /** Per-bar colors (by index) — overrides color and thresholds */
  barColors?: string[];
  /** Grouped bars — multiple dataKeys */
  series?: { dataKey: string; label: string; color: string }[];
  /** Show a reference line at this Y value */
  referenceLine?: number;
  xTickFormatter?: (value: string) => string;
  yTickFormatter?: (value: number) => string;
  showLegend?: boolean;
}

const tooltipStyle = {
  backgroundColor: '#1e2230',
  border: '1px solid #353b4a',
  borderRadius: '8px',
  fontSize: '12px',
  fontFamily: "'JetBrains Mono', monospace",
  color: '#e8eaf0',
  padding: '8px 12px',
  boxShadow: 'none',
};

export function BarChart({
  data,
  dataKey,
  xKey,
  height,
  thresholds,
  color,
  barColors,
  series,
  referenceLine,
  xTickFormatter,
  yTickFormatter,
  showLegend = false,
}: BarChartProps) {
  const barColor = color ?? CHART_COLORS[0]!;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid
          stroke={RECHARTS_THEME.grid.stroke}
          strokeWidth={RECHARTS_THEME.grid.strokeWidth}
          vertical={false}
        />
        <XAxis
          dataKey={xKey}
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={xTickFormatter}
          interval="preserveStartEnd"
          minTickGap={30}
        />
        <YAxis
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={yTickFormatter}
          width={42}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: RECHARTS_THEME.tooltip.label, marginBottom: 4 }}
          cursor={{ fill: 'rgba(255,255,255,0.06)' }}
        />
        {showLegend && (
          <Legend
            iconType="rect"
            iconSize={10}
            wrapperStyle={{ fontSize: '11px', fontFamily: "'DM Sans', sans-serif", color: '#8b90a0' }}
          />
        )}
        {referenceLine != null && (
          <ReferenceLine
            y={referenceLine}
            stroke="#ef4444"
            strokeWidth={1}
            strokeDasharray="4 3"
            opacity={0.5}
          />
        )}
        {series ? (
          series.map((s) => (
            <Bar
              key={s.dataKey}
              dataKey={s.dataKey}
              name={s.label}
              fill={s.color}
              opacity={0.7}
              radius={[3, 3, 0, 0]}
            />
          ))
        ) : (
          <Bar dataKey={dataKey} radius={[3, 3, 0, 0]} opacity={0.7}>
            {data.map((entry, i) => {
              let fill = barColor;
              if (barColors) {
                fill = barColors[i % barColors.length]!;
              } else if (thresholds) {
                const val = entry[dataKey] as number;
                if (val > thresholds.high) fill = '#ef4444';
                else if (val > thresholds.low) fill = '#fbbf24';
                else fill = '#34d399';
              }
              return <Cell key={i} fill={fill} />;
            })}
          </Bar>
        )}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
