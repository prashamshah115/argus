import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_THEME } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

type ChartType = 'line' | 'bar' | 'area';
type YFormat = 'number' | 'percent' | 'currency' | 'compact';

interface ChartPoint {
  x: string | number;
  y: number;
  series?: string;
}

export interface ChatChartArgs {
  type: ChartType;
  data: ChartPoint[];
  title?: string;
  xLabel?: string;
  yLabel?: string;
  yFormat?: YFormat;
}

interface ChatChartProps {
  args: ChatChartArgs;
}

function formatValue(value: number, format: YFormat | undefined): string {
  if (!Number.isFinite(value)) return '—';
  switch (format) {
    case 'percent':
      // Treat the value as already-in-percent units (4.32 → "4.32%").
      // Most finance data (yields, inflation rates) comes that way.
      return `${value.toFixed(2)}%`;
    case 'currency':
      if (Math.abs(value) >= 1_000_000_000)
        return `$${(value / 1_000_000_000).toFixed(2)}B`;
      if (Math.abs(value) >= 1_000_000)
        return `$${(value / 1_000_000).toFixed(2)}M`;
      if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
      return `$${value.toFixed(2)}`;
    case 'compact':
      if (Math.abs(value) >= 1_000_000_000)
        return `${(value / 1_000_000_000).toFixed(2)}B`;
      if (Math.abs(value) >= 1_000_000)
        return `${(value / 1_000_000).toFixed(2)}M`;
      if (Math.abs(value) >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
      return value.toFixed(2);
    case 'number':
    default:
      return value.toLocaleString(undefined, { maximumFractionDigits: 4 });
  }
}

function formatXTick(value: unknown): string {
  if (typeof value === 'string') {
    // Trim ISO date strings to MMM-DD for readability when they look like a date
    if (/^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(5, 10);
    return value;
  }
  if (typeof value === 'number') return String(value);
  return String(value ?? '');
}

interface PivotedShape {
  rows: Record<string, unknown>[];
  seriesKeys: string[];
}

/**
 * Pivot the flat ChartPoint[] into the wide shape Recharts expects:
 * - Single-series  → [{ x, value: y }, ...] keyed on "value"
 * - Multi-series   → [{ x, [seriesA]: y, [seriesB]: y, ... }, ...]
 */
function pivot(data: ChartPoint[]): PivotedShape {
  const hasSeries = data.some((p) => p.series !== undefined);
  if (!hasSeries) {
    return {
      rows: data.map((p) => ({ x: p.x, value: p.y })),
      seriesKeys: ['value'],
    };
  }
  const xKeys: (string | number)[] = [];
  const seen = new Set<string | number>();
  for (const p of data) {
    if (!seen.has(p.x)) {
      seen.add(p.x);
      xKeys.push(p.x);
    }
  }
  const rowsByX = new Map<string | number, Record<string, unknown>>();
  const seriesSeen = new Set<string>();
  const seriesKeys: string[] = [];
  for (const p of data) {
    const series = p.series ?? 'value';
    if (!seriesSeen.has(series)) {
      seriesSeen.add(series);
      seriesKeys.push(series);
    }
    const row = rowsByX.get(p.x) ?? { x: p.x };
    row[series] = p.y;
    rowsByX.set(p.x, row);
  }
  const rows = xKeys.map((x) => rowsByX.get(x)!).filter(Boolean);
  return { rows, seriesKeys };
}

export function ChatChart({ args }: ChatChartProps) {
  const { type, data, title, xLabel, yLabel, yFormat } = args;

  const { rows, seriesKeys } = useMemo(() => pivot(data), [data]);

  if (rows.length === 0 || seriesKeys.length === 0) {
    return (
      <div className="my-2 rounded-lg border border-border-subtle bg-surface-secondary px-3 py-2 text-[11px] text-text-muted">
        Empty chart data
      </div>
    );
  }

  const showLegend = seriesKeys.length > 1;

  const sharedCommon = (
    <>
      <CartesianGrid
        stroke={CHART_THEME.grid.stroke}
        strokeWidth={CHART_THEME.grid.strokeWidth}
        vertical={false}
      />
      <XAxis
        dataKey="x"
        tick={CHART_THEME.axis.tick}
        axisLine={false}
        tickLine={false}
        tickFormatter={formatXTick}
        interval="preserveStartEnd"
        minTickGap={28}
        label={
          xLabel
            ? {
                value: xLabel,
                position: 'insideBottom',
                offset: -2,
                fill: CHART_THEME.surface.textMuted,
                fontSize: 10,
              }
            : undefined
        }
      />
      <YAxis
        tick={CHART_THEME.axis.tick}
        axisLine={false}
        tickLine={false}
        tickFormatter={(v: number) => formatValue(v, yFormat)}
        width={56}
        // Auto-fit the y-domain to the data range with a small padding so the
        // line isn't pinned to the top/bottom edges. Recharts' default forces 0
        // into the domain which crushes lines that hover in a narrow band.
        domain={[
          (dataMin: number) => {
            const pad = Math.max(Math.abs(dataMin) * 0.05, 1e-6);
            return Number.isFinite(dataMin) ? Number((dataMin - pad).toFixed(6)) : 0;
          },
          (dataMax: number) => {
            const pad = Math.max(Math.abs(dataMax) * 0.05, 1e-6);
            return Number.isFinite(dataMax) ? Number((dataMax + pad).toFixed(6)) : 1;
          },
        ]}
        allowDecimals
        label={
          yLabel
            ? {
                value: yLabel,
                angle: -90,
                position: 'insideLeft',
                fill: CHART_THEME.surface.textMuted,
                fontSize: 10,
                style: { textAnchor: 'middle' },
              }
            : undefined
        }
      />
      <Tooltip
        contentStyle={CHART_THEME.tooltip.contentStyle}
        labelStyle={CHART_THEME.tooltip.labelStyle}
        cursor={CHART_THEME.cursor.line}
        formatter={(value, name) => [
          typeof value === 'number' ? formatValue(value, yFormat) : String(value ?? ''),
          name as string,
        ]}
      />
      {showLegend && (
        <Legend
          iconType="rect"
          iconSize={8}
          wrapperStyle={{
            fontSize: '10px',
            fontFamily: CHART_THEME.fonts.sans,
            color: CHART_THEME.surface.textSecondary,
            paddingTop: 6,
          }}
        />
      )}
    </>
  );

  const renderSeries = () =>
    seriesKeys.map((key, i) => {
      const color = CHART_THEME.series[i % CHART_THEME.series.length]!;
      if (type === 'bar') {
        return (
          <Bar key={key} dataKey={key} name={key} fill={color} radius={[2, 2, 0, 0]} />
        );
      }
      if (type === 'area') {
        return (
          <Area
            key={key}
            type="monotone"
            dataKey={key}
            name={key}
            stroke={color}
            strokeWidth={1.8}
            fill={color}
            fillOpacity={0.12}
            dot={false}
          />
        );
      }
      return (
        <Line
          key={key}
          type="monotone"
          dataKey={key}
          name={key}
          stroke={color}
          strokeWidth={1.8}
          dot={false}
        />
      );
    });

  return (
    <div
      className={cn(
        'my-2 overflow-hidden rounded-lg border border-border-subtle bg-surface-secondary',
      )}
    >
      {title && (
        <div className="border-b border-border-subtle px-3 py-2 text-[12px] font-semibold text-text-primary">
          {title}
        </div>
      )}
      <div className="px-2 py-2">
        <ResponsiveContainer width="100%" height={300}>
          {type === 'bar' ? (
            <BarChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
              {sharedCommon}
              {renderSeries()}
            </BarChart>
          ) : type === 'area' ? (
            <AreaChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
              {sharedCommon}
              {renderSeries()}
            </AreaChart>
          ) : (
            <ComposedChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
              {sharedCommon}
              {renderSeries()}
            </ComposedChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}
