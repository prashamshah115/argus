import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Area,
  ComposedChart,
} from 'recharts';
import { CHART_THEME } from '@/lib/chart-theme';

interface Series {
  dataKey: string;
  label: string;
  color?: string;
  dashed?: boolean;
}

interface LineChartProps {
  data: Record<string, unknown>[];
  series: Series[];
  xKey: string;
  height: number;
  xTickFormatter?: (value: string) => string;
  yTickFormatter?: (value: number) => string;
  showArea?: boolean;
  showLegend?: boolean;
  showGrid?: boolean;
}

export function LineChart({
  data,
  series,
  xKey,
  height,
  xTickFormatter,
  yTickFormatter,
  showArea = false,
  showLegend = false,
  showGrid = true,
}: LineChartProps) {
  const ChartComp = showArea ? ComposedChart : RechartsLineChart;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ChartComp data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        {showGrid && (
          <CartesianGrid
            stroke={CHART_THEME.grid.stroke}
            strokeWidth={CHART_THEME.grid.strokeWidth}
            vertical={false}
          />
        )}
        <XAxis
          dataKey={xKey}
          tick={CHART_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={xTickFormatter ?? ((v: string) => v.slice?.(5) ?? v)}
          interval="preserveStartEnd"
          minTickGap={40}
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
          cursor={CHART_THEME.cursor.line}
        />
        {showLegend && (
          <Legend
            iconType="rect"
            iconSize={10}
            wrapperStyle={{ fontSize: '11px', fontFamily: CHART_THEME.fonts.sans, color: CHART_THEME.surface.textSecondary }}
          />
        )}
        {series.map((s, i) => {
          const color = s.color ?? CHART_THEME.series[i % CHART_THEME.series.length]!;
          return showArea ? (
            <Area
              key={s.dataKey}
              type="monotone"
              dataKey={s.dataKey}
              name={s.label}
              stroke={color}
              strokeWidth={2}
              fill={color}
              fillOpacity={0.08}
              dot={false}
              strokeDasharray={s.dashed ? '4 3' : undefined}
            />
          ) : (
            <Line
              key={s.dataKey}
              type="monotone"
              dataKey={s.dataKey}
              name={s.label}
              stroke={color}
              strokeWidth={2}
              dot={false}
              strokeDasharray={s.dashed ? '4 3' : undefined}
            />
          );
        })}
      </ChartComp>
    </ResponsiveContainer>
  );
}
