import { useRef, useEffect, useState, useCallback } from 'react';
import * as d3 from 'd3';
import type { IVSurfacePoint, FlowSurfaceResult } from '@dataplat/sdk';
import { CHART_THEME } from '@/lib/chart-theme';

type PutCallFilter = 'call' | 'put' | 'both';

interface SurfaceHeatmapProps {
  data: IVSurfacePoint[];
  /** Flow surface data (separate from IV surface) */
  flowData?: FlowSurfaceResult;
  currentPrice?: number;
  height: number;
  /** Which metric to encode as cell color */
  metric?: 'iv' | 'delta' | 'volume' | 'oi' | 'volOi' | 'bias' | 'flow' | 'flowBias';
  /** Filter by put/call type */
  putCallFilter?: PutCallFilter;
}

/** Format large numbers compactly (1.2M, 450K) */
function formatCompact(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}K`;
  return v.toFixed(0);
}

const METRIC_CONFIG = {
  iv: {
    label: 'IV',
    format: (v: number) => `${(v * 100).toFixed(0)}%`,
    domain: (values: number[]) => [Math.max(0, d3.min(values) ?? 0), d3.max(values) ?? 1] as [number, number],
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.surface.tertiary,
      CHART_THEME.series[5], // orange (low IV)
      CHART_THEME.series[1], // purple (mid IV)
      CHART_THEME.series[7], // cyan (high IV)
    ])).domain(domain),
    legend: {
      left: { label: 'Low IV', color: CHART_THEME.series[5] },
      center: { label: '', color: CHART_THEME.series[1] },
      right: { label: 'High IV', color: CHART_THEME.series[7] },
    },
  },
  delta: {
    label: 'Delta',
    format: (v: number) => v.toFixed(2),
    domain: () => [0, 1] as [number, number],
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.semantic.negative, // 0 delta (OTM)
      CHART_THEME.series[4],         // amber
      CHART_THEME.semantic.positive,  // 1 delta (ITM)
    ])).domain(domain),
    legend: {
      left: { label: 'OTM (0)', color: CHART_THEME.semantic.negative },
      center: { label: 'ATM', color: CHART_THEME.series[4] },
      right: { label: 'ITM (1)', color: CHART_THEME.semantic.positive },
    },
  },
  volume: {
    label: 'Volume',
    format: formatCompact,
    domain: (values: number[]) => [0, d3.max(values) ?? 1] as [number, number],
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.surface.tertiary,
      CHART_THEME.series[0], // blue (low volume)
      CHART_THEME.series[1], // purple (mid volume)
      CHART_THEME.series[7], // pink (high volume)
    ])).domain(domain),
    legend: {
      left: { label: 'Low', color: CHART_THEME.series[0] },
      center: { label: '', color: CHART_THEME.series[1] },
      right: { label: 'High', color: CHART_THEME.series[7] },
    },
  },
  oi: {
    label: 'Open Interest',
    format: formatCompact,
    domain: (values: number[]) => [0, d3.max(values) ?? 1] as [number, number],
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.surface.tertiary,
      CHART_THEME.series[6], // cyan (low OI)
      CHART_THEME.series[0], // blue (mid OI)
      CHART_THEME.series[1], // purple (high OI)
    ])).domain(domain),
    legend: {
      left: { label: 'Low', color: CHART_THEME.series[6] },
      center: { label: '', color: CHART_THEME.series[0] },
      right: { label: 'High', color: CHART_THEME.series[1] },
    },
  },
  volOi: {
    label: 'Vol/OI',
    format: (v: number) => v >= 1 ? `${v.toFixed(1)}x` : v.toFixed(2),
    domain: () => [0, 1.5] as [number, number], // 0 → 0.5 → 1.0+
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.surface.tertiary,  // 0 (low activity)
      CHART_THEME.series[3],         // amber at ~0.5 (elevated)
      CHART_THEME.semantic.negative, // red at 1.0+ (very high)
    ])).domain(domain),
    legend: {
      left: { label: 'Normal', color: CHART_THEME.series[3] },
      center: { label: '0.5x', color: CHART_THEME.series[4] },
      right: { label: 'Unusual (1x+)', color: CHART_THEME.semantic.negative },
    },
  },
  bias: {
    label: 'Bias',
    format: (v: number) => v > 0 ? `+${(v * 100).toFixed(0)}% C` : `${(v * 100).toFixed(0)}% P`,
    domain: () => [-1, 1] as [number, number], // -1 (all puts) to +1 (all calls)
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.semantic.negative, // -1: put heavy (red)
      '#a855f7',                      // -0.5: put leaning (purple)
      CHART_THEME.surface.borderSubtle, // 0: neutral (gray)
      CHART_THEME.series[0],          // +0.5: call leaning (blue)
      CHART_THEME.series[6],          // +1: call heavy (cyan)
    ])).domain(domain),
    legend: {
      left: { label: 'Puts', color: CHART_THEME.semantic.negative },
      center: { label: 'Neutral', color: CHART_THEME.surface.borderSubtle },
      right: { label: 'Calls', color: CHART_THEME.series[6] },
    },
  },
  flow: {
    label: 'Flow ($)',
    format: (v: number) => {
      const absVal = Math.abs(v);
      const sign = v >= 0 ? '+' : '';
      if (absVal >= 1_000_000) return `${sign}$${(v / 1_000_000).toFixed(1)}M`;
      if (absVal >= 1_000) return `${sign}$${(v / 1_000).toFixed(0)}K`;
      return `${sign}$${v.toFixed(0)}`;
    },
    // Symmetric domain centered at 0
    domain: (values: number[]) => {
      const maxAbs = Math.max(...values.map(Math.abs), 1);
      return [-maxAbs, maxAbs] as [number, number];
    },
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.semantic.negative, // -max: strong bearish (red)
      '#dc2626',                      // -mid: bearish
      CHART_THEME.surface.tertiary,  // 0: neutral (dark gray)
      '#22c55e',                      // +mid: bullish
      CHART_THEME.semantic.positive, // +max: strong bullish (green)
    ])).domain(domain),
    legend: {
      left: { label: 'Bearish', color: CHART_THEME.semantic.negative },
      center: { label: 'Neutral', color: CHART_THEME.surface.tertiary },
      right: { label: 'Bullish', color: CHART_THEME.semantic.positive },
    },
  },
  flowBias: {
    label: 'Flow Bias',
    format: (v: number) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(0)}%`,
    domain: () => [-1, 1] as [number, number], // Fixed domain
    scale: (domain: [number, number]) => d3.scaleSequential(d3.interpolateRgbBasis([
      CHART_THEME.semantic.negative, // -1: all bearish
      '#dc2626',
      CHART_THEME.surface.tertiary,  // 0: neutral
      '#22c55e',
      CHART_THEME.semantic.positive, // +1: all bullish
    ])).domain(domain),
    legend: {
      left: { label: '-100% Bear', color: CHART_THEME.semantic.negative },
      center: { label: 'Neutral', color: CHART_THEME.surface.tertiary },
      right: { label: '+100% Bull', color: CHART_THEME.semantic.positive },
    },
  },
} as const;

type MetricType = keyof typeof METRIC_CONFIG;

export function SurfaceHeatmap({ data, flowData, currentPrice, height: heightProp, metric = 'iv', putCallFilter = 'both' }: SurfaceHeatmapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedCell, setSelectedCell] = useState<{ strike: number; expiration: string; value: number; dte: number } | null>(null);

  // Check if this is a flow metric
  const isFlowMetric = metric === 'flow' || metric === 'flowBias';

  const render = useCallback(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    
    // For flow metrics, check flowData; for others, check data
    if (!container || !svg) return;
    if (isFlowMetric && (!flowData?.points || flowData.points.length === 0)) return;
    if (!isFlowMetric && data.length === 0) return;

    // Wait until the container has real dimensions
    const width = container.clientWidth;
    const height = heightProp === -1 ? container.clientHeight : heightProp;
    if (width === 0 || height === 0) return;

    const m = { top: 28, right: 12, bottom: 28, left: 56 };
    const iW = width - m.left - m.right;
    const iH = height - m.top - m.bottom;

    if (iW <= 0 || iH <= 0) return;

    // Filter out expired expirations (expiration < today)
    const today = new Date().toISOString().slice(0, 10);
    const todayDate = new Date(today);

    // Bucket strikes into $5 intervals for consistent grid across all expirations
    const BUCKET_SIZE = 5;
    const bucketStrike = (s: number) => Math.round(s / BUCKET_SIZE) * BUCKET_SIZE;

    let cells: { expiration: string; strike: number; value: number; dte: number }[] = [];
    let expirations: string[] = [];
    let visibleStrikes: number[] = [];

    if (isFlowMetric) {
      // === FLOW METRICS: Use flowData.points ===
      const points = flowData!.points.filter(p => p.expiration >= today);
      if (points.length === 0) return;

      // For flow metrics, bucket and aggregate netFlow or biasRatio
      const rollup = d3.rollup(
        points,
        (pts) => {
          if (metric === 'flow') {
            // Sum net flow for the bucket
            return d3.sum(pts, p => p.netFlow) ?? 0;
          } else {
            // Average bias ratio, weighted by total notional
            const totalNotional = d3.sum(pts, p => p.bullishNotional + p.bearishNotional) ?? 0;
            if (totalNotional === 0) return 0;
            const weightedBias = d3.sum(pts, p => p.biasRatio * (p.bullishNotional + p.bearishNotional)) ?? 0;
            return weightedBias / totalNotional;
          }
        },
        p => p.expiration,
        p => bucketStrike(p.strike),
      );

      expirations = [...new Set(points.map(p => p.expiration))].sort();
      const bucketedStrikes = [...new Set(points.map(p => bucketStrike(p.strike)))].sort(d3.ascending);

      // Focus strikes around ATM (±15% if price available)
      const mid = currentPrice ?? (bucketedStrikes[Math.floor(bucketedStrikes.length / 2)] ?? 0);
      const strikeRange = mid * 0.15;
      visibleStrikes = bucketedStrikes.filter(s => s >= mid - strikeRange && s <= mid + strikeRange);

      if (visibleStrikes.length === 0 || expirations.length === 0) return;

      // Build cells array for flow
      for (const exp of expirations) {
        const expDate = new Date(exp);
        const dte = Math.round((expDate.getTime() - todayDate.getTime()) / 86400000);
        if (dte < 0) continue;
        for (const strike of visibleStrikes) {
          const val = rollup.get(exp)?.get(strike);
          // For flow metrics, 0 is valid (neutral)
          if (val != null && !isNaN(val)) {
            cells.push({ expiration: exp, strike, value: val, dte });
          }
        }
      }
    } else {
      // === IV SURFACE METRICS: Use data (IVSurfacePoint[]) ===
      const notExpired = data.filter(d => d.expiration >= today);
      if (notExpired.length === 0) return;

      // For bias metric, we need both calls and puts; for others, apply filter
      const filtered = metric === 'bias'
        ? notExpired
        : notExpired.filter(d => {
            if (putCallFilter === 'call' && d.putCall !== 'call') return false;
            if (putCallFilter === 'put' && d.putCall !== 'put') return false;
            return true;
          });
      if (filtered.length === 0) return;

      // Group by expiration and bucketed strike, aggregating by metric
      const getMetricValue = (d: IVSurfacePoint): number => {
        switch (metric) {
          case 'iv': return d.impliedVol;
          case 'delta': return Math.abs(d.delta); // Use absolute delta
          case 'volume': return d.volume;
          case 'oi': return d.openInterest;
          case 'volOi': return d.openInterest > 0 ? d.volume / d.openInterest : 0;
          default: return d.impliedVol;
        }
      };

      // For volume/oi, sum instead of average; for ratios/greeks, average
      const aggregate = (values: IVSurfacePoint[]): number => {
        if (metric === 'volume' || metric === 'oi') {
          return d3.sum(values, getMetricValue) ?? 0;
        }
        if (metric === 'volOi') {
          const totalVol = d3.sum(values, d => d.volume) ?? 0;
          const totalOi = d3.sum(values, d => d.openInterest) ?? 0;
          return totalOi > 0 ? totalVol / totalOi : 0;
        }
        if (metric === 'bias') {
          const callVol = d3.sum(values.filter(d => d.putCall === 'call'), d => d.volume) ?? 0;
          const putVol = d3.sum(values.filter(d => d.putCall === 'put'), d => d.volume) ?? 0;
          const total = callVol + putVol;
          return total > 0 ? (callVol - putVol) / total : 0;
        }
        return d3.mean(values, getMetricValue) ?? 0;
      };

      const rollup = d3.rollup(
        filtered,
        aggregate,
        d => d.expiration,
        d => bucketStrike(d.strike),
      );

      expirations = [...new Set(filtered.map(d => d.expiration))].sort();
      const bucketedStrikes = [...new Set(filtered.map(d => bucketStrike(d.strike)))].sort(d3.ascending);

      // Focus strikes around ATM (±15% if price available)
      const mid = currentPrice ?? (bucketedStrikes[Math.floor(bucketedStrikes.length / 2)] ?? 0);
      const strikeRange = mid * 0.15;
      visibleStrikes = bucketedStrikes.filter(s => s >= mid - strikeRange && s <= mid + strikeRange);

      if (visibleStrikes.length === 0 || expirations.length === 0) return;

      // Build cells array
      for (const exp of expirations) {
        const expDate = new Date(exp);
        const dte = Math.round((expDate.getTime() - todayDate.getTime()) / 86400000);
        if (dte < 0) continue;
        for (const strike of visibleStrikes) {
          const val = rollup.get(exp)?.get(strike);
          // For bias, 0 is valid (neutral); for others, require > 0
          const isValid = metric === 'bias'
            ? val != null && !isNaN(val)
            : val != null && !isNaN(val) && val > 0;
          if (isValid) {
            cells.push({ expiration: exp, strike, value: val!, dte });
          }
        }
      }
    }

    if (cells.length === 0) return;

    const metricValues = cells.map(c => c.value);
    const config = METRIC_CONFIG[metric as MetricType];
    const domain = config.domain(metricValues);
    const colorScale = config.scale(domain);

    // Clear previous render
    d3.select(svg).selectAll('*').remove();

    const svgEl = d3.select(svg)
      .attr('width', width)
      .attr('height', height);

    const g = svgEl.append('g')
      .attr('transform', `translate(${m.left},${m.top})`);

    // X scale — expirations
    const x = d3.scaleBand()
      .domain(expirations)
      .range([0, iW])
      .padding(0.02);

    // Y scale — strikes (DESCENDING so high strikes at top)
    const y = d3.scaleBand()
      .domain([...visibleStrikes].sort(d3.descending).map(String))
      .range([0, iH])
      .padding(0.01);

    // X axis — expiration labels (MM-DD format)
    g.append('g')
      .attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(x)
        .tickFormat(d => d.slice(5))
        .tickSize(0)
      )
      .call(g => g.select('.domain').remove())
      .selectAll('text')
      .attr('class', 'x-label')
      .style('font-family', CHART_THEME.fonts.mono)
      .style('font-size', '9px')
      .style('fill', CHART_THEME.surface.textMuted);

    // Rotate x labels if too many expirations
    if (expirations.length > 15) {
      g.selectAll('.x-label')
        .attr('transform', 'rotate(-45)')
        .style('text-anchor', 'end');
    }

    // Y axis — strike labels (every Nth to avoid crowding)
    const yTickFilter = Math.max(1, Math.floor(visibleStrikes.length / 12));
    g.append('g')
      .call(d3.axisLeft(y)
        .tickSize(0)
        .tickValues(
          visibleStrikes.filter((_, i) => i % yTickFilter === 0).map(String)
        )
      )
      .call(g => g.select('.domain').remove())
      .selectAll('text')
      .style('font-family', CHART_THEME.fonts.mono)
      .style('font-size', '9px')
      .style('fill', CHART_THEME.surface.textMuted);

    // ATM reference line
    if (currentPrice) {
      const atmStrike = visibleStrikes.reduce((prev, curr) =>
        Math.abs(curr - currentPrice) < Math.abs(prev - currentPrice) ? curr : prev
      );
      const atmY = y(String(atmStrike));
      if (atmY != null) {
        g.append('line')
          .attr('x1', 0)
          .attr('x2', iW)
          .attr('y1', atmY + y.bandwidth() / 2)
          .attr('y2', atmY + y.bandwidth() / 2)
          .attr('stroke', CHART_THEME.surface.textPrimary)
          .attr('stroke-width', 1.5)
          .attr('stroke-dasharray', '6 3')
          .attr('opacity', 0.9);
      }
    }

    // Cells — render as rectangles
    g.selectAll('rect')
      .data(cells)
      .join('rect')
      .attr('x', d => x(d.expiration) ?? 0)
      .attr('y', d => y(String(d.strike)) ?? 0)
      .attr('width', Math.max(0, x.bandwidth()))
      .attr('height', Math.max(0, y.bandwidth()))
      .attr('rx', 1.5)
      .attr('fill', d => colorScale(d.value))
      .attr('opacity', 0.85)
      .style('cursor', 'pointer')
      .on('mouseenter', (event, d) => {
        d3.select(event.currentTarget)
          .attr('opacity', 1)
          .attr('stroke', CHART_THEME.surface.textPrimary)
          .attr('stroke-width', 1);
        setSelectedCell(d);
      })
      .on('mouseleave', (event) => {
        d3.select(event.currentTarget)
          .attr('opacity', 0.85)
          .attr('stroke', 'none');
        setSelectedCell(null);
      });

    // DTE group dividers
    const dteBreaks = [7, 30, 90];
    for (const breakDte of dteBreaks) {
      const beforeExp = expirations.find(exp => {
        const d = Math.round((new Date(exp).getTime() - todayDate.getTime()) / 86400000);
        return d > breakDte;
      });
      if (beforeExp) {
        const xPos = x(beforeExp);
        if (xPos != null) {
          g.append('line')
            .attr('x1', xPos - 1)
            .attr('x2', xPos - 1)
            .attr('y1', -8)
            .attr('y2', iH)
            .attr('stroke', CHART_THEME.surface.borderSubtle)
            .attr('stroke-width', 0.5);
        }
      }
    }

  }, [data, flowData, currentPrice, heightProp, metric, putCallFilter, isFlowMetric]);

  useEffect(() => {
    // Use rAF to ensure container is laid out before D3 render
    const rafId = requestAnimationFrame(() => {
      render();
    });
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => render());
    observer.observe(container);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [render]);

  const config = METRIC_CONFIG[metric as MetricType];
  const legend = 'legend' in config ? config.legend : null;

  const containerStyle = heightProp === -1
    ? { height: '100%', minHeight: 0 }
    : { height: heightProp, minHeight: heightProp };

  return (
    <div ref={containerRef} className="relative w-full h-full" style={containerStyle}>
      <svg ref={svgRef} className="w-full h-full" />
      {/* Tooltip */}
      {selectedCell && (
        <div
          className="absolute pointer-events-none z-20 rounded-lg border border-border-default bg-surface-secondary px-3 py-2"
          style={{ top: 8, right: 12 }}
        >
          <div className="flex items-center gap-3">
            <span className="font-mono text-[13px] font-bold text-text-primary">
              ${selectedCell.strike.toFixed(0)}
            </span>
            <span className="text-[11px] text-text-muted">
              {selectedCell.expiration.slice(5)} · {selectedCell.dte}d
            </span>
            <span className="font-mono text-[13px] font-semibold" style={{ color: CHART_THEME.surface.accent }}>
              {config.format(selectedCell.value)}
            </span>
          </div>
        </div>
      )}
      {/* Flow date display */}
      {isFlowMetric && flowData?.tradeDate && (
        <div className="absolute top-1 right-12 text-[10px] text-text-muted font-mono">
          Flow · {new Date(flowData.tradeDate).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
        </div>
      )}
      {/* Color legend */}
      {legend && (
        <div className="absolute top-1 left-14 flex items-center gap-2 bg-surface-secondary/80 px-2 py-1 rounded">
          <span className="text-[10px] font-medium" style={{ color: legend.left.color }}>
            {legend.left.label}
          </span>
          <div
            className="w-24 h-1.5 rounded-sm"
            style={{
              background: `linear-gradient(to right, ${legend.left.color}, ${legend.center.color}, ${legend.right.color})`,
            }}
          />
          <span className="text-[10px] font-medium" style={{ color: legend.right.color }}>
            {legend.right.label}
          </span>
        </div>
      )}
    </div>
  );
}
