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
import { CHART_THEME } from '@/lib/chart-theme';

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
  const barColor = color ?? CHART_THEME.series[0]!;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid
          stroke={CHART_THEME.grid.stroke}
          strokeWidth={CHART_THEME.grid.strokeWidth}
          vertical={false}
        />
        <XAxis
          dataKey={xKey}
          tick={CHART_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={xTickFormatter}
          interval="preserveStartEnd"
          minTickGap={30}
        />
        <YAxis
          tick={CHART_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={yTickFormatter}
          width={42}
        />
        <Tooltip
          contentStyle={CHART_THEME.tooltip.contentStyle}
          labelStyle={CHART_THEME.tooltip.labelStyle}
          cursor={CHART_THEME.cursor.bar}
        />
        {showLegend && (
          <Legend
            iconType="rect"
            iconSize={10}
            wrapperStyle={{ fontSize: '11px', fontFamily: CHART_THEME.fonts.sans, color: CHART_THEME.surface.textSecondary }}
          />
        )}
        {referenceLine != null && (
          <ReferenceLine
            y={referenceLine}
            stroke={CHART_THEME.semantic.momentumDown}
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
                if (val > thresholds.high) fill = CHART_THEME.semantic.momentumDown;
                else if (val > thresholds.low) fill = CHART_THEME.semantic.warning;
                else fill = CHART_THEME.semantic.positive;
              }
              return <Cell key={i} fill={fill} />;
            })}
          </Bar>
        )}
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}
