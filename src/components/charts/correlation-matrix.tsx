import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import { CHART_THEME } from '@/lib/chart-theme';

// ── Types ──────────────────────────────────────────────────────────

export interface CorrelationPair {
  tickerA: string;
  tickerB: string;
  correlation: number;
}

interface CorrelationMatrixProps {
  /** Pairwise correlation data (only upper triangle needed) */
  data: CorrelationPair[];
  /** Optional ticker display names (ticker → name) */
  names?: Record<string, string>;
  /** Optional grouping for visual separators (group → tickers[]) */
  groups?: Record<string, string[]>;
  /** Height in pixels */
  height?: number;
  /** Callback when a cell is clicked */
  onCellClick?: (tickerA: string, tickerB: string, correlation: number) => void;
}

interface TooltipState {
  x: number;
  y: number;
  tickerA: string;
  tickerB: string;
  nameA: string;
  nameB: string;
  correlation: number;
}

// ── Correlation color scale ────────────────────────────────────────

function correlationColor(corr: number): string {
  // Diverging scale: red (-1) → gray (0) → green (+1)
  const scale = d3.scaleLinear<string>()
    .domain([-1, -0.5, 0, 0.5, 1])
    .range([
      CHART_THEME.heat.negStrong,  // -1.0
      CHART_THEME.heat.neg,        // -0.5
      CHART_THEME.heat.neutral,    // 0.0
      CHART_THEME.heat.pos,        // +0.5
      CHART_THEME.heat.posStrong,  // +1.0
    ])
    .clamp(true);
  return scale(corr);
}

// ── Component ──────────────────────────────────────────────────────

export function CorrelationMatrix({
  data,
  names = {},
  groups,
  height = 500,
  onCellClick,
}: CorrelationMatrixProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  // Build sorted ticker list from groups or data
  const tickers = useMemo(() => {
    if (groups) {
      // Use group order
      return Object.values(groups).flat();
    }
    // Extract unique tickers from data
    const set = new Set<string>();
    for (const d of data) {
      set.add(d.tickerA);
      set.add(d.tickerB);
    }
    return [...set].sort();
  }, [data, groups]);

  // Build correlation lookup map
  const corrMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of data) {
      map.set(`${d.tickerA}|${d.tickerB}`, d.correlation);
      map.set(`${d.tickerB}|${d.tickerA}`, d.correlation); // symmetric
    }
    // Diagonal = 1.0
    for (const t of tickers) {
      map.set(`${t}|${t}`, 1.0);
    }
    return map;
  }, [data, tickers]);

  // Group boundaries for divider lines
  const groupBoundaries = useMemo(() => {
    if (!groups) return [];
    const boundaries: number[] = [];
    let idx = 0;
    for (const groupTickers of Object.values(groups)) {
      idx += groupTickers.length;
      boundaries.push(idx);
    }
    // Remove last boundary (end of matrix)
    boundaries.pop();
    return boundaries;
  }, [groups]);

  const render = useCallback(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg || tickers.length === 0) return;

    const containerWidth = container.clientWidth;
    if (containerWidth === 0) return;

    // Margins for axis labels
    const m = { top: 60, right: 40, bottom: 40, left: 70 };
    
    // Calculate the maximum square size that fits, then expand to fill width
    const availableWidth = containerWidth - m.left - m.right;
    const availableHeight = height - m.top - m.bottom;
    
    // Use the full available width for a square matrix
    const size = Math.min(availableWidth, availableHeight);
    const cellSize = size / tickers.length;
    
    // Center the matrix horizontally if there's extra space
    const xOffset = (availableWidth - size) / 2;

    // Clear and setup SVG
    d3.select(svg).selectAll('*').remove();
    const svgEl = d3.select(svg)
      .attr('width', containerWidth)
      .attr('height', m.top + size + m.bottom);

    const g = svgEl.append('g')
      .attr('transform', `translate(${m.left + xOffset},${m.top})`);

    // Scales
    const x = d3.scaleBand()
      .domain(tickers)
      .range([0, size])
      .padding(0.02);

    const y = d3.scaleBand()
      .domain(tickers)
      .range([0, size])
      .padding(0.02);

    // Draw cells
    for (let i = 0; i < tickers.length; i++) {
      for (let j = 0; j < tickers.length; j++) {
        const tA = tickers[i]!;
        const tB = tickers[j]!;
        const corr = corrMap.get(`${tA}|${tB}`) ?? 0;

        const cell = g.append('rect')
          .attr('x', x(tB) ?? 0)
          .attr('y', y(tA) ?? 0)
          .attr('width', Math.max(0, x.bandwidth()))
          .attr('height', Math.max(0, y.bandwidth()))
          .attr('fill', correlationColor(corr))
          .attr('rx', 1)
          .style('cursor', 'pointer');

        // Interactions
        cell
          .on('mouseenter', (event: MouseEvent) => {
            d3.select(event.currentTarget as Element)
              .attr('stroke', CHART_THEME.surface.textPrimary)
              .attr('stroke-width', 1.5);

            const [mx, my] = d3.pointer(event, container);
            setTooltip({
              x: mx + 12,
              y: my - 12,
              tickerA: tA,
              tickerB: tB,
              nameA: names[tA] ?? tA,
              nameB: names[tB] ?? tB,
              correlation: corr,
            });
          })
          .on('mouseleave', (event: MouseEvent) => {
            d3.select(event.currentTarget as Element)
              .attr('stroke', 'none');
            setTooltip(null);
          })
          .on('click', () => {
            onCellClick?.(tA, tB, corr);
          });

        // Cell text for larger cells
        if (cellSize > 28) {
          g.append('text')
            .attr('x', (x(tB) ?? 0) + x.bandwidth() / 2)
            .attr('y', (y(tA) ?? 0) + y.bandwidth() / 2)
            .attr('text-anchor', 'middle')
            .attr('dominant-baseline', 'middle')
            .attr('font-family', CHART_THEME.fonts.mono)
            .attr('font-size', cellSize > 40 ? '10px' : '8px')
            .attr('fill', Math.abs(corr) > 0.6 ? CHART_THEME.surface.textPrimary : CHART_THEME.surface.textMuted)
            .attr('pointer-events', 'none')
            .text(corr.toFixed(2));
        }
      }
    }

    // Draw group dividers
    for (const boundary of groupBoundaries) {
      const pos = boundary * cellSize;
      // Vertical line
      g.append('line')
        .attr('x1', pos)
        .attr('x2', pos)
        .attr('y1', 0)
        .attr('y2', size)
        .attr('stroke', CHART_THEME.surface.borderDefault)
        .attr('stroke-width', 1.5);
      // Horizontal line
      g.append('line')
        .attr('x1', 0)
        .attr('x2', size)
        .attr('y1', pos)
        .attr('y2', pos)
        .attr('stroke', CHART_THEME.surface.borderDefault)
        .attr('stroke-width', 1.5);
    }

    // X axis labels (top)
    const xAxis = g.append('g')
      .attr('transform', 'translate(0,-4)');

    xAxis.selectAll('text')
      .data(tickers)
      .join('text')
      .attr('x', t => (x(t) ?? 0) + x.bandwidth() / 2)
      .attr('y', 0)
      .attr('text-anchor', 'start')
      .attr('transform', t => `rotate(-45, ${(x(t) ?? 0) + x.bandwidth() / 2}, 0)`)
      .attr('font-family', CHART_THEME.fonts.mono)
      .attr('font-size', '9px')
      .attr('fill', CHART_THEME.surface.textMuted)
      .text(t => t.replace('=F', ''));

    // Y axis labels (left)
    const yAxis = g.append('g')
      .attr('transform', 'translate(-4,0)');

    yAxis.selectAll('text')
      .data(tickers)
      .join('text')
      .attr('x', 0)
      .attr('y', t => (y(t) ?? 0) + y.bandwidth() / 2)
      .attr('text-anchor', 'end')
      .attr('dominant-baseline', 'middle')
      .attr('font-family', CHART_THEME.fonts.mono)
      .attr('font-size', '9px')
      .attr('fill', CHART_THEME.surface.textMuted)
      .text(t => t.replace('=F', ''));

  }, [tickers, corrMap, names, groupBoundaries, height, onCellClick]);

  useEffect(() => {
    const rafId = requestAnimationFrame(() => render());
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => render());
    observer.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [render]);

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-text-muted">
        No correlation data available
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <svg ref={svgRef} />

      {/* Tooltip */}
      {tooltip && (
        <div
          className="absolute pointer-events-none z-50 rounded-lg border border-border-subtle bg-surface-tertiary px-3 py-2.5 min-w-[200px]"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-[12px] font-semibold text-text-primary">
              {tooltip.tickerA.replace('=F', '')}
            </span>
            <span className="text-[10px] text-text-muted">vs</span>
            <span className="font-mono text-[12px] font-semibold text-text-primary">
              {tooltip.tickerB.replace('=F', '')}
            </span>
          </div>
          <div className="text-[10px] text-text-muted mb-2 truncate">
            {tooltip.nameA} × {tooltip.nameB}
          </div>
          <div
            className="font-mono text-[16px] font-bold"
            style={{ color: correlationColor(tooltip.correlation) }}
          >
            {tooltip.correlation >= 0 ? '+' : ''}{tooltip.correlation.toFixed(3)}
          </div>
        </div>
      )}

      {/* Color legend */}
      <div className="absolute bottom-2 right-4 flex items-center gap-2 bg-surface-secondary/90 px-3 py-1.5 rounded border border-border-subtle">
        <span className="text-[10px] font-semibold" style={{ color: CHART_THEME.heat.negStrong }}>
          −1
        </span>
        <div
          className="w-20 h-2 rounded-sm"
          style={{
            background: `linear-gradient(to right, ${CHART_THEME.heat.negStrong}, ${CHART_THEME.heat.neutral}, ${CHART_THEME.heat.posStrong})`,
          }}
        />
        <span className="text-[10px] font-semibold" style={{ color: CHART_THEME.heat.posStrong }}>
          +1
        </span>
      </div>
    </div>
  );
}
