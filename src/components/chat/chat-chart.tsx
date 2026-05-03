import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Label,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import { CHART_THEME } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';
import { ChatChartCandlestick, type CandlePoint } from './chat-chart-candlestick';
import { ChatChartHeatmap, type HeatPoint } from './chat-chart-heatmap';

type ChartType = 'line' | 'bar' | 'area' | 'scatter' | 'candlestick' | 'heatmap';
type YFormat = 'number' | 'percent' | 'currency' | 'compact';

interface ChartPoint {
  x: string | number;
  y: number;
  series?: string;
  label?: string;
}

export interface HLine {
  price: number;
  label: string;
  color?: string;
  style?: 'solid' | 'dashed';
}

export interface VLine {
  x: string | number;
  label: string;
  color?: string;
  style?: 'solid' | 'dashed';
}

export interface TrendLine {
  from: { x: string | number; y: number };
  to: { x: string | number; y: number };
  label?: string;
  color?: string;
  style?: 'solid' | 'dashed';
  extend?: boolean;
}

export interface ChatChartArgs {
  type: ChartType;
  data: ChartPoint[] | CandlePoint[] | HeatPoint[];
  title?: string;
  xLabel?: string;
  yLabel?: string;
  yFormat?: YFormat;
  hLines?: HLine[];
  vLines?: VLine[];
  trendLines?: TrendLine[];
}

interface ChatChartProps {
  args: ChatChartArgs;
}

function formatValue(value: number, format: YFormat | undefined): string {
  if (!Number.isFinite(value)) return '—';
  switch (format) {
    case 'percent':
      // Treat the value as already-in-percent units (4.32 → "4.32%").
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

const PLOT_HEIGHT = 300;

export function ChatChart({ args }: ChatChartProps) {
  const { type, data, title, xLabel, yLabel, yFormat, hLines, vLines, trendLines } = args;

  // ── Specialized renderers (different libs) ────────────────────────
  if (type === 'candlestick') {
    return (
      <ChartCard title={title}>
        <div className="px-2 py-2">
          <ChatChartCandlestick
            data={data as CandlePoint[]}
            height={PLOT_HEIGHT}
            hLines={hLines}
            vLines={vLines}
            trendLines={trendLines}
          />
        </div>
      </ChartCard>
    );
  }

  if (type === 'heatmap') {
    return (
      <ChartCard title={title}>
        <div className="px-3 py-3">
          <ChatChartHeatmap
            data={data as HeatPoint[]}
            xLabel={xLabel}
            yLabel={yLabel}
          />
        </div>
      </ChartCard>
    );
  }

  // ── Recharts-driven types: line, area, bar, scatter ────────────────
  return (
    <ChartCard title={title}>
      <div className="px-2 py-2">
        <RechartsRenderer
          type={type}
          data={data as ChartPoint[]}
          xLabel={xLabel}
          yLabel={yLabel}
          yFormat={yFormat}
          hLines={hLines}
          vLines={vLines}
          trendLines={trendLines}
        />
      </div>
    </ChartCard>
  );
}

interface ChartCardProps {
  title?: string;
  children: React.ReactNode;
}

function ChartCard({ title, children }: ChartCardProps) {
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
      {children}
    </div>
  );
}

interface RechartsRendererProps {
  type: 'line' | 'bar' | 'area' | 'scatter';
  data: ChartPoint[];
  xLabel?: string;
  yLabel?: string;
  yFormat?: YFormat;
  hLines?: HLine[];
  vLines?: VLine[];
  trendLines?: TrendLine[];
}

function RechartsRenderer({
  type,
  data,
  xLabel,
  yLabel,
  yFormat,
  hLines,
  vLines,
  trendLines,
}: RechartsRendererProps) {
  // All hooks at the top — React rules of hooks require unconditional calls.
  const { rows, seriesKeys } = useMemo(() => pivot(data), [data]);
  const scatterGroups = useMemo(() => groupBySeries(data), [data]);

  // Pre-compute a STABLE [min, max] domain. Recharts ≥ 3.x recurses into
  // RenderedTicksReporter on every prop change; passing fresh inline
  // domain functions per render triggers a setState loop and crashes
  // ("Maximum update depth exceeded"). A memoized array prevents that.
  // Includes hLine prices so reference lines stay inside the plot area.
  const yDomain = useMemo<[number, number]>(() => {
    let min = Infinity;
    let max = -Infinity;
    for (const row of rows) {
      for (const k of seriesKeys) {
        const v = row[k];
        if (typeof v === 'number' && Number.isFinite(v)) {
          if (v < min) min = v;
          if (v > max) max = v;
        }
      }
    }
    if (hLines) {
      for (const h of hLines) {
        if (Number.isFinite(h.price)) {
          if (h.price < min) min = h.price;
          if (h.price > max) max = h.price;
        }
      }
    }
    if (trendLines) {
      for (const t of trendLines) {
        for (const v of [t.from.y, t.to.y]) {
          if (Number.isFinite(v)) {
            if (v < min) min = v;
            if (v > max) max = v;
          }
        }
      }
    }
    if (!Number.isFinite(min) || !Number.isFinite(max)) return [0, 1];
    if (min === max) {
      const bump = Math.max(Math.abs(min) * 0.05, 1);
      return [Number((min - bump).toFixed(6)), Number((max + bump).toFixed(6))];
    }
    const span = max - min;
    const pad = Math.max(span * 0.05, 1e-6);
    return [Number((min - pad).toFixed(6)), Number((max + pad).toFixed(6))];
  }, [rows, seriesKeys, hLines, trendLines]);

  if (rows.length === 0 || seriesKeys.length === 0) {
    return (
      <div className="text-[11px] text-text-muted">Empty chart data</div>
    );
  }

  const showLegend = seriesKeys.length > 1;

  // Common axis config — used by line/area/bar; scatter overrides x type.
  const xAxis = (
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
  );

  const yAxis = (
    <YAxis
      tick={CHART_THEME.axis.tick}
      axisLine={false}
      tickLine={false}
      tickFormatter={(v: number) => formatValue(v, yFormat)}
      width={56}
      domain={yDomain}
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
  );

  const grid = (
    <CartesianGrid
      stroke={CHART_THEME.grid.stroke}
      strokeWidth={CHART_THEME.grid.strokeWidth}
      vertical={false}
    />
  );

  const tooltip = (
    <Tooltip
      contentStyle={CHART_THEME.tooltip.contentStyle}
      labelStyle={CHART_THEME.tooltip.labelStyle}
      cursor={CHART_THEME.cursor.line}
      formatter={(value, name) => [
        typeof value === 'number' ? formatValue(value, yFormat) : String(value ?? ''),
        name as string,
      ]}
    />
  );

  const legend = showLegend ? (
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
  ) : null;

  const renderHLines = () =>
    (hLines ?? []).map((h, i) => {
      const color = h.color ?? CHART_THEME.series[i % CHART_THEME.series.length]!;
      return (
        <ReferenceLine
          key={`h-${i}-${h.price}`}
          y={h.price}
          stroke={color}
          strokeWidth={1}
          strokeDasharray={h.style === 'solid' ? undefined : '4 3'}
          ifOverflow="extendDomain"
        >
          <Label
            value={h.label}
            position="right"
            fill={color}
            fontSize={10}
            fontFamily={CHART_THEME.fonts.mono}
          />
        </ReferenceLine>
      );
    });

  const renderVLines = () =>
    (vLines ?? []).map((v, i) => {
      const color = v.color ?? CHART_THEME.surface.accent;
      return (
        <ReferenceLine
          key={`v-${i}-${String(v.x)}`}
          x={v.x as string | number}
          stroke={color}
          strokeWidth={1}
          strokeDasharray={v.style === 'solid' ? undefined : '4 3'}
          ifOverflow="extendDomain"
        >
          <Label
            value={v.label}
            position="top"
            fill={color}
            fontSize={10}
            fontFamily={CHART_THEME.fonts.mono}
          />
        </ReferenceLine>
      );
    });

  const renderTrendLines = () =>
    (trendLines ?? []).map((t, i) => {
      const color = t.color ?? CHART_THEME.series[i % CHART_THEME.series.length]!;
      // Compute the segment endpoints. For extend, project the line forward to
      // the last x in the data.
      let endX = t.to.x;
      let endY = t.to.y;
      if (t.extend && rows.length > 0) {
        const lastX = rows[rows.length - 1]?.x;
        const fromXNum = typeof t.from.x === 'number' ? t.from.x : Date.parse(String(t.from.x));
        const toXNum = typeof t.to.x === 'number' ? t.to.x : Date.parse(String(t.to.x));
        const lastXNum = typeof lastX === 'number' ? lastX : Date.parse(String(lastX));
        if (
          Number.isFinite(fromXNum) &&
          Number.isFinite(toXNum) &&
          Number.isFinite(lastXNum) &&
          toXNum !== fromXNum &&
          lastXNum > toXNum
        ) {
          const slope = (t.to.y - t.from.y) / (toXNum - fromXNum);
          endY = t.to.y + slope * (lastXNum - toXNum);
          endX = lastX as string | number;
        }
      }
      return (
        <ReferenceLine
          key={`t-${i}`}
          stroke={color}
          strokeWidth={1.4}
          strokeDasharray={t.style === 'solid' ? undefined : '4 3'}
          ifOverflow="extendDomain"
          segment={[
            { x: t.from.x, y: t.from.y },
            { x: endX, y: endY },
          ]}
        >
          {t.label && (
            <Label
              value={t.label}
              position="insideTopRight"
              fill={color}
              fontSize={10}
              fontFamily={CHART_THEME.fonts.mono}
            />
          )}
        </ReferenceLine>
      );
    });

  if (type === 'scatter') {
    // Scatter expects each series as its own <Scatter data={...} />.
    return (
      <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
        <ScatterChart margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
          {grid}
          <XAxis
            type="number"
            dataKey="x"
            tick={CHART_THEME.axis.tick}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v: number) => formatValue(v, 'number')}
            domain={['auto', 'auto']}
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
          {yAxis}
          <ZAxis range={[40, 40]} />
          <Tooltip
            contentStyle={CHART_THEME.tooltip.contentStyle}
            labelStyle={CHART_THEME.tooltip.labelStyle}
            cursor={{ strokeDasharray: '4 3', stroke: CHART_THEME.surface.accent }}
            formatter={(value, name) => [
              typeof value === 'number' ? formatValue(value, yFormat) : String(value ?? ''),
              name as string,
            ]}
          />
          {legend}
          {renderHLines()}
          {renderTrendLines()}
          {scatterGroups.map((g, i) => (
            <Scatter
              key={g.label}
              name={g.label}
              data={g.points}
              fill={CHART_THEME.series[i % CHART_THEME.series.length]!}
            />
          ))}
        </ScatterChart>
      </ResponsiveContainer>
    );
  }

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
    <ResponsiveContainer width="100%" height={PLOT_HEIGHT}>
      {type === 'bar' ? (
        <BarChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {renderHLines()}
          {renderVLines()}
          {renderTrendLines()}
          {renderSeries()}
        </BarChart>
      ) : type === 'area' ? (
        <AreaChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {renderHLines()}
          {renderVLines()}
          {renderTrendLines()}
          {renderSeries()}
        </AreaChart>
      ) : (
        <ComposedChart data={rows} margin={{ top: 6, right: 12, bottom: 6, left: 0 }}>
          {grid}
          {xAxis}
          {yAxis}
          {tooltip}
          {legend}
          {renderHLines()}
          {renderVLines()}
          {renderTrendLines()}
          {renderSeries()}
        </ComposedChart>
      )}
    </ResponsiveContainer>
  );
}

interface ScatterGroup {
  label: string;
  points: { x: number; y: number; label?: string }[];
}

function groupBySeries(data: ChartPoint[]): ScatterGroup[] {
  const map = new Map<string, ScatterGroup>();
  for (const p of data) {
    const label = p.series ?? 'value';
    const group = map.get(label) ?? { label, points: [] };
    if (typeof p.x === 'number' && typeof p.y === 'number') {
      group.points.push({ x: p.x, y: p.y, label: p.label });
    }
    map.set(label, group);
  }
  return Array.from(map.values());
}
