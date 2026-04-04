import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import type { TreemapTicker } from '@dataplat/sdk';

interface TreemapHeatmapProps {
  data: TreemapTicker[];
  width?: number;
  height?: number;
  onTickerClick?: (ticker: string) => void;
}

/** 7-stop heatmap: strong red → neutral gray → strong green */
const heatScale = d3.scaleLinear<string>()
  .domain([-5, -2.5, -0.5, 0, 0.5, 2.5, 5])
  .range(['#dc2626', '#ef4444', '#7f1d1d', '#374151', '#064e3b', '#10b981', '#059669'])
  .clamp(true);

export function TreemapHeatmap({
  data,
  width: propWidth,
  height = 420,
  onTickerClick,
}: TreemapHeatmapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = propWidth ?? container.clientWidth;

    // Flat hierarchy: root → tickers (no sector grouping)
    const hierarchyData = {
      name: 'root',
      children: data.map((t) => ({
        name: t.ticker,
        fullName: t.name,
        sector: t.sector,
        value: t.marketCap,
        changePct: t.changePct,
        close: t.close,
      })),
    };

    const root = d3.hierarchy(hierarchyData)
      .sum((d: any) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    d3.treemap<any>()
      .size([width, height])
      .paddingOuter(2)
      .paddingInner(1)
      .round(true)(root);

    const svgSel = d3.select(svg)
      .attr('width', width)
      .attr('height', height);

    svgSel.selectAll('*').remove();

    // Ticker tiles
    const leaves = root.leaves();
    const groups = svgSel.selectAll<SVGGElement, any>('g.tile')
      .data(leaves)
      .join('g')
      .attr('class', 'tile')
      .attr('transform', (d: any) => `translate(${d.x0},${d.y0})`)
      .style('cursor', 'pointer')
      .on('click', (_e: any, d: any) => {
        if (onTickerClick) onTickerClick(d.data.name);
      });

    // Tile background
    groups.append('rect')
      .attr('width', (d: any) => Math.max(0, d.x1 - d.x0))
      .attr('height', (d: any) => Math.max(0, d.y1 - d.y0))
      .attr('rx', 2)
      .attr('fill', (d: any) => heatScale(d.data.changePct))
      .attr('stroke', '#0a0b0e')
      .attr('stroke-width', 0.5)
      .on('mouseenter', function () {
        d3.select(this).attr('stroke', '#e8eaf0').attr('stroke-width', 1);
      })
      .on('mouseleave', function () {
        d3.select(this).attr('stroke', '#0a0b0e').attr('stroke-width', 0.5);
      });

    // Labels — scale with tile size
    groups.each(function (d: any) {
      const w = d.x1 - d.x0;
      const h = d.y1 - d.y0;
      const g = d3.select(this);
      const pct = d.data.changePct;
      const hasName = w > 90 && h > 50;
      const hasPct = w > 40 && h > 30;
      const hasTicker = w > 28 && h > 16;

      // Vertical centering offset based on how many lines we show
      const lines = (hasTicker ? 1 : 0) + (hasPct ? 1 : 0) + (hasName ? 1 : 0);
      const lineH = 14;
      const startY = h / 2 - ((lines - 1) * lineH) / 2;
      let row = 0;

      // Ticker symbol
      if (hasTicker) {
        g.append('text')
          .attr('x', w / 2)
          .attr('y', startY + row * lineH)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'central')
          .attr('fill', '#e8eaf0')
          .attr('font-size', w > 80 ? '12px' : w > 50 ? '10px' : '8px')
          .attr('font-weight', '700')
          .attr('font-family', "'JetBrains Mono', monospace")
          .text(d.data.name);
        row++;
      }

      // Change %
      if (hasPct) {
        g.append('text')
          .attr('x', w / 2)
          .attr('y', startY + row * lineH)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'central')
          .attr('fill', pct >= 0 ? '#a7f3d0' : '#fca5a5')
          .attr('font-size', w > 80 ? '12px' : '9px')
          .attr('font-weight', '600')
          .attr('font-family', "'JetBrains Mono', monospace")
          .text(`${pct >= 0 ? '+' : ''}${pct.toFixed(2)}%`);
        row++;
      }

      // Company name (truncated)
      if (hasName) {
        const maxChars = Math.floor(w / 6);
        const name = (d.data.fullName ?? '').slice(0, maxChars);
        g.append('text')
          .attr('x', w / 2)
          .attr('y', startY + row * lineH)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'central')
          .attr('fill', '#8b90a0')
          .attr('font-size', '8px')
          .attr('font-weight', '400')
          .attr('font-family', "'DM Sans', sans-serif")
          .text(name);
      }
    });

  }, [data, propWidth, height, onTickerClick]);

  return (
    <div ref={containerRef} style={{ width: '100%', overflow: 'hidden' }}>
      <svg ref={svgRef} />
    </div>
  );
}
