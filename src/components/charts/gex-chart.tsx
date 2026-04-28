import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import type { GEXPoint } from '@dataplat/sdk';
import { CHART_THEME } from '@/lib/chart-theme';

interface GEXChartProps {
  data: GEXPoint[];
  currentPrice?: number;
  height: number;
}

export function GEXChart({ data, currentPrice, height }: GEXChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 28, left: 48 };
    const iW = width - m.left - m.right;
    const iH = height - m.top - m.bottom;

    // Filter to ±10% around current price
    const mid = currentPrice ?? data[Math.floor(data.length / 2)]?.strike ?? 0;
    const range = mid * 0.1;
    const filtered = data.filter((d) => d.strike >= mid - range && d.strike <= mid + range);
    if (filtered.length === 0) return;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3.scaleBand<number>().domain(filtered.map((d) => d.strike)).range([0, iW]).padding(0.15);
    const maxAbs = d3.max(filtered, (d) => Math.abs(d.netGamma)) ?? 1;
    const y = d3.scaleLinear().domain([-maxAbs, maxAbs]).range([iH, 0]).nice();

    // Grid
    y.ticks(5).forEach((t) => {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t))
        .attr('stroke', CHART_THEME.surface.borderSubtle).attr('stroke-width', 0.5);
    });

    // Zero line
    g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(0)).attr('y2', y(0))
      .attr('stroke', CHART_THEME.surface.borderDefault).attr('stroke-width', 1);

    // Bars
    filtered.forEach((d) => {
      const bx = x(d.strike) ?? 0;
      const bw = x.bandwidth();
      const barY = d.netGamma >= 0 ? y(d.netGamma) : y(0);
      const barH = Math.abs(y(d.netGamma) - y(0));
      g.append('rect')
        .attr('x', bx).attr('y', barY).attr('width', bw).attr('height', barH)
        .attr('rx', 2)
        .attr('fill', d.netGamma >= 0 ? CHART_THEME.semantic.positive : CHART_THEME.semantic.momentumDown)
        .attr('opacity', 0.7);
    });

    // Current price line
    if (currentPrice) {
      const closest = filtered.reduce((p, c) =>
        Math.abs(c.strike - currentPrice) < Math.abs(p.strike - currentPrice) ? c : p);
      const cx = (x(closest.strike) ?? 0) + x.bandwidth() / 2;
      g.append('line').attr('x1', cx).attr('x2', cx).attr('y1', 0).attr('y2', iH)
        .attr('stroke', CHART_THEME.surface.accent).attr('stroke-width', 1.5).attr('stroke-dasharray', '4,3');
    }

    // Axes
    const tickEvery = Math.max(1, Math.floor(filtered.length / 10));
    g.append('g').attr('transform', `translate(0,${iH})`)
      .call(d3.axisBottom(x).tickValues(filtered.filter((_, i) => i % tickEvery === 0).map((d) => d.strike)))
      .call((a) => {
        a.select('.domain').remove();
        a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', CHART_THEME.surface.textMuted).attr('font-size', '8px')
          .attr('font-family', CHART_THEME.fonts.mono);
      });

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => {
      const v = Number(d);
      return Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v}`;
    })).call((a) => {
      a.select('.domain').remove();
      a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', CHART_THEME.surface.textMuted).attr('font-size', '9px')
        .attr('font-family', CHART_THEME.fonts.mono);
    });
  }, [data, currentPrice, height]);

  return (
    <div ref={ref} className="w-full">
      <svg ref={svgRef} />
    </div>
  );
}
