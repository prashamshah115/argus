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
import { RECHARTS_THEME, CHART_COLORS } from '@/lib/constants';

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
            stroke={RECHARTS_THEME.grid.stroke}
            strokeWidth={RECHARTS_THEME.grid.strokeWidth}
            vertical={false}
          />
        )}
        <XAxis
          dataKey={xKey}
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={xTickFormatter ?? ((v: string) => v.slice?.(5) ?? v)}
          interval="preserveStartEnd"
          minTickGap={40}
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
          cursor={{ stroke: '#5b8cff', strokeWidth: 1, strokeDasharray: '4 3' }}
        />
        {showLegend && (
          <Legend
            iconType="rect"
            iconSize={10}
            wrapperStyle={{ fontSize: '11px', fontFamily: "'DM Sans', sans-serif", color: '#8b90a0' }}
          />
        )}
        {series.map((s, i) => {
          const color = s.color ?? CHART_COLORS[i % CHART_COLORS.length]!;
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
