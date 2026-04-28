import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceDot,
  Legend,
} from 'recharts';
import { CHART_THEME } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

interface SeasonalityDataPoint {
  month: string;       // "Jan", "Feb", etc.
  avgLow: number;      // 10-year range low
  avgHigh: number;     // 10-year range high
  average: number;     // 10-year average
  current?: number;    // Current year value (undefined for future months)
}

interface SeasonalityChartProps {
  data: SeasonalityDataPoint[];
  commodity: string;
  currentMonth?: number; // 0-11, for "You are here" marker
  height?: number;
  className?: string;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * SeasonalityChart — line chart showing seasonal pattern with current year overlay.
 * X-axis: months (Jan-Dec)
 * Gray area: 10-year average range
 * Blue line: 10-year average
 * Orange line: current year
 * Marker showing "You are here"
 */
export function SeasonalityChart({
  data,
  commodity,
  currentMonth,
  height = 280,
  className,
}: SeasonalityChartProps) {
  // Find current month marker position
  const currentMarkerData = currentMonth !== undefined && data[currentMonth]
    ? data[currentMonth]
    : null;

  return (
    <div
      className={cn(
        'rounded-lg border border-border-subtle bg-surface-secondary p-2',
        className
      )}
    >
      <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2">
        {commodity} Seasonality
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid
            stroke={CHART_THEME.grid.stroke}
            strokeWidth={CHART_THEME.grid.strokeWidth}
            vertical={false}
          />
          <XAxis
            dataKey="month"
            tick={CHART_THEME.axis.tick}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <YAxis
            tick={CHART_THEME.axis.tick}
            axisLine={false}
            tickLine={false}
            width={45}
            tickFormatter={(v: number) => v.toFixed(0)}
          />
          <Tooltip
            contentStyle={CHART_THEME.tooltip.contentStyle}
            labelStyle={CHART_THEME.tooltip.labelStyle}
            cursor={CHART_THEME.cursor.line}
            formatter={(value) => `${Number(value).toFixed(2)}`}
          />
          <Legend
            iconType="rect"
            iconSize={10}
            wrapperStyle={{
              fontSize: '10px',
              fontFamily: CHART_THEME.fonts.sans,
              color: CHART_THEME.surface.textSecondary,
              paddingTop: '8px',
            }}
          />

          {/* 10-year range band (gray area) */}
          <Area
            type="monotone"
            dataKey="avgHigh"
            name="10Y Range"
            stroke="none"
            fill={CHART_THEME.surface.borderDefault}
            fillOpacity={0.4}
          />
          <Area
            type="monotone"
            dataKey="avgLow"
            name=""
            stroke="none"
            fill={CHART_THEME.surface.primary}
            legendType="none"
          />

          {/* 10-year average line (blue) */}
          <Line
            type="monotone"
            dataKey="average"
            name="10Y Avg"
            stroke={CHART_THEME.series[0]}
            strokeWidth={2}
            dot={false}
          />

          {/* Current year line (orange) - animated draw effect */}
          <Line
            type="monotone"
            dataKey="current"
            name="Current Year"
            stroke={CHART_THEME.series[5]} // orange
            strokeWidth={2.5}
            dot={false}
            connectNulls={false}
            isAnimationActive={true}
            animationDuration={1500}
            animationEasing="ease-out"
          />

          {/* "You are here" marker */}
          {currentMarkerData && currentMarkerData.current !== undefined && (
            <ReferenceDot
              x={MONTHS[currentMonth!]}
              y={currentMarkerData.current}
              r={6}
              fill={CHART_THEME.series[5]}
              stroke={CHART_THEME.surface.primary}
              strokeWidth={2}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
      
      {/* "You are here" indicator below chart */}
      {currentMonth !== undefined && (
        <div className="flex items-center justify-center gap-1.5 mt-2">
          <div
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: CHART_THEME.series[5] }}
          />
          <span className="text-[10px] text-text-muted">
            You are here ({MONTHS[currentMonth]})
          </span>
        </div>
      )}
    </div>
  );
}

export { MONTHS };
