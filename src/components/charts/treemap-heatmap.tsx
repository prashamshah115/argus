import { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import type { TreemapTicker } from '@dataplat/sdk';

interface TreemapHeatmapProps {
  data: TreemapTicker[];
  height: number;
  onTickerClick?: (ticker: string) => void;
}

function heatColor(pct: number): string {
  const clamped = Math.max(-5, Math.min(5, pct));
  const t = (clamped + 5) / 10;
  const scale = d3.scaleLinear<string>()
    .domain([0, 0.3, 0.45, 0.5, 0.55, 0.7, 1])
    .range(['#dc2626', '#ef4444', '#f87171', '#374151', '#34d399', '#10b981', '#059669']);
  return scale(t);
}

export function TreemapHeatmap({ data, height, onTickerClick }: TreemapHeatmapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const sectors = useMemo(() => {
    const grouped = new Map<string, TreemapTicker[]>();
    for (const t of data) {
      const s = t.sector || 'Other';
      if (!grouped.has(s)) grouped.set(s, []);
      grouped.get(s)!.push(t);
    }
    return {
      name: 'root',
      children: [...grouped.entries()].map(([name, tickers]) => ({
        name,
        children: tickers.map((t) => ({
          name: t.ticker,
          value: Math.max(t.marketCap, 1),
          changePct: t.changePct,
          fullName: t.name,
        })),
      })),
    };
  }, [data]);

  useEffect(() => {
    const container = ref.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = container.clientWidth;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();

    const root = d3.hierarchy(sectors)
      .sum((d: any) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    d3.treemap<typeof sectors>()
      .size([width, height])
      .paddingInner(2)
      .paddingOuter(2)
      .round(true)(root as any);

    const leaves = (root as any).leaves();
    const g = svgSel.append('g');

    for (const leaf of leaves) {
      const d = leaf.data as any;
      const w = leaf.x1 - leaf.x0;
      const h = leaf.y1 - leaf.y0;
      if (w < 2 || h < 2) continue;

      const group = g.append('g')
        .attr('transform', `translate(${leaf.x0},${leaf.y0})`)
        .style('cursor', 'pointer')
        .on('click', () => onTickerClick?.(d.name));

      group.append('rect')
        .attr('width', w)
        .attr('height', h)
        .attr('fill', heatColor(d.changePct ?? 0))
        .attr('rx', 2);

      if (w > 36 && h > 20) {
        group.append('text')
          .attr('x', 4).attr('y', 13)
          .attr('fill', '#e8eaf0')
          .attr('font-size', w > 70 ? '11px' : '9px')
          .attr('font-weight', '700')
          .attr('font-family', "'JetBrains Mono', monospace")
          .text(d.name);
      }

      if (w > 50 && h > 34) {
        const pct = d.changePct ?? 0;
        group.append('text')
          .attr('x', 4).attr('y', 28)
          .attr('fill', '#e8eaf0')
          .attr('font-size', w > 80 ? '14px' : '11px')
          .attr('font-weight', '600')
          .attr('font-family', "'JetBrains Mono', monospace")
          .attr('opacity', 0.9)
          .text(`${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`);
      }

      if (w > 80 && h > 48) {
        group.append('text')
          .attr('x', 4).attr('y', 42)
          .attr('fill', '#8b90a0')
          .attr('font-size', '9px')
          .attr('font-family', "'DM Sans', sans-serif")
          .text((d.fullName ?? '').slice(0, Math.floor(w / 6)));
      }
    }
  }, [data, height, sectors, onTickerClick]);

  return (
    <div ref={ref} className="w-full">
      <svg ref={svgRef} />
    </div>
  );
}
