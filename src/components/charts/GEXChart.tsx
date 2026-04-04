import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import type { GEXPoint } from '@dataplat/sdk';

interface GEXChartProps {
  data: GEXPoint[];
  currentPrice?: number;
  width?: number;
  height?: number;
}

export function GEXChart({
  data,
  currentPrice,
  width: propWidth,
  height = 200,
}: GEXChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = propWidth ?? container.clientWidth;
    const margin = { top: 12, right: 16, bottom: 28, left: 48 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    // Filter to strikes near the money (±15% of current price or mid of data)
    const mid = currentPrice ?? data[Math.floor(data.length / 2)]?.strike ?? 0;
    const range = mid * 0.12;
    const filtered = data.filter((d) => d.strike >= mid - range && d.strike <= mid + range);
    if (filtered.length === 0) return;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();

    const g = svgSel.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const x = d3.scaleBand<number>()
      .domain(filtered.map((d) => d.strike))
      .range([0, innerW])
      .padding(0.15);

    const maxAbs = d3.max(filtered, (d) => Math.abs(d.netGamma)) ?? 1;

    const y = d3.scaleLinear()
      .domain([-maxAbs, maxAbs])
      .range([innerH, 0])
      .nice();

    // Grid
    g.selectAll('.grid')
      .data(y.ticks(5))
      .join('line')
      .attr('x1', 0).attr('x2', innerW)
      .attr('y1', (d) => y(d)).attr('y2', (d) => y(d))
      .attr('stroke', '#1c2028').attr('stroke-width', 0.5);

    // Zero line
    g.append('line')
      .attr('x1', 0).attr('x2', innerW)
      .attr('y1', y(0)).attr('y2', y(0))
      .attr('stroke', '#252a36').attr('stroke-width', 1);

    // Bars
    g.selectAll('.bar')
      .data(filtered)
      .join('rect')
      .attr('x', (d) => x(d.strike) ?? 0)
      .attr('width', x.bandwidth())
      .attr('y', (d) => d.netGamma >= 0 ? y(d.netGamma) : y(0))
      .attr('height', (d) => Math.abs(y(d.netGamma) - y(0)))
      .attr('rx', 1.5)
      .attr('fill', (d) => d.netGamma >= 0 ? '#10b981' : '#ef4444')
      .attr('opacity', 0.8)
      .on('mouseenter', function () { d3.select(this).attr('opacity', 1); })
      .on('mouseleave', function () { d3.select(this).attr('opacity', 0.8); });

    // Current price marker
    if (currentPrice) {
      const closestStrike = filtered.reduce((prev, curr) =>
        Math.abs(curr.strike - currentPrice) < Math.abs(prev.strike - currentPrice) ? curr : prev,
      );
      const cx = (x(closestStrike.strike) ?? 0) + x.bandwidth() / 2;
      g.append('line')
        .attr('x1', cx).attr('x2', cx)
        .attr('y1', 0).attr('y2', innerH)
        .attr('stroke', '#5b8cff')
        .attr('stroke-width', 1.5)
        .attr('stroke-dasharray', '4,3');

      g.append('text')
        .attr('x', cx + 4).attr('y', 10)
        .attr('fill', '#5b8cff')
        .attr('font-size', '9px')
        .attr('font-weight', '600')
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(`$${currentPrice.toFixed(0)}`);
    }

    // X axis — show subset of strikes
    const tickEvery = Math.max(1, Math.floor(filtered.length / 12));
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(
        d3.axisBottom(x)
          .tickValues(filtered.filter((_, i) => i % tickEvery === 0).map((d) => d.strike))
          .tickFormat((d) => `${d}`),
      )
      .call((a) => {
        a.select('.domain').remove();
        a.selectAll('.tick line').remove();
        a.selectAll('.tick text')
          .attr('fill', '#555b6e')
          .attr('font-size', '8px')
          .attr('font-family', "'JetBrains Mono', monospace");
      });

    // Y axis
    g.append('g')
      .call(d3.axisLeft(y).ticks(5).tickFormat((d) => {
        const v = Number(d);
        if (Math.abs(v) >= 1e6) return `${(v / 1e6).toFixed(1)}M`;
        if (Math.abs(v) >= 1e3) return `${(v / 1e3).toFixed(0)}K`;
        return `${v}`;
      }))
      .call((a) => {
        a.select('.domain').remove();
        a.selectAll('.tick line').remove();
        a.selectAll('.tick text')
          .attr('fill', '#555b6e')
          .attr('font-size', '9px')
          .attr('font-family', "'JetBrains Mono', monospace");
      });

  }, [data, currentPrice, propWidth, height]);

  return (
    <div ref={containerRef} style={{ width: '100%', overflow: 'hidden' }}>
      <svg ref={svgRef} />
    </div>
  );
}
