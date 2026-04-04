import { useRef, useEffect } from 'react';
import * as d3 from 'd3';
import type { MomentumBar } from '@dataplat/sdk';

interface MomentumChartProps {
  data: MomentumBar[];
  width?: number;
  height?: number;
}

export function MomentumChart({
  data,
  width: propWidth,
  height = 200,
}: MomentumChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = propWidth ?? container.clientWidth;
    const margin = { top: 12, right: 12, bottom: 24, left: 40 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svgSel = d3.select(svg)
      .attr('width', width)
      .attr('height', height);

    svgSel.selectAll('*').remove();

    const g = svgSel.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    // Scales
    const x = d3.scaleBand<string>()
      .domain(data.map((d) => d.date))
      .range([0, innerW])
      .padding(0.25);

    const maxAbs = Math.max(
      d3.max(data, (d) => Math.abs(d.returnPct)) ?? 5,
      2,
    );

    const y = d3.scaleLinear()
      .domain([-maxAbs, maxAbs])
      .range([innerH, 0])
      .nice();

    // Grid lines
    g.selectAll('.grid-line')
      .data(y.ticks(5))
      .join('line')
      .attr('class', 'grid-line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => y(d))
      .attr('y2', (d) => y(d))
      .attr('stroke', '#1c2028')
      .attr('stroke-width', 0.5);

    // Zero line
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', y(0))
      .attr('y2', y(0))
      .attr('stroke', '#252a36')
      .attr('stroke-width', 1);

    // Bars
    g.selectAll('.bar')
      .data(data)
      .join('rect')
      .attr('class', 'bar')
      .attr('x', (d) => x(d.date) ?? 0)
      .attr('width', x.bandwidth())
      .attr('y', (d) => d.returnPct >= 0 ? y(d.returnPct) : y(0))
      .attr('height', (d) => Math.abs(y(d.returnPct) - y(0)))
      .attr('rx', 2)
      .attr('fill', (d) => d.returnPct >= 0 ? '#10b981' : '#ef4444')
      .attr('opacity', 0.85)
      .on('mouseenter', function () {
        d3.select(this).attr('opacity', 1);
      })
      .on('mouseleave', function () {
        d3.select(this).attr('opacity', 0.85);
      });

    // X axis — show every Nth label to avoid crowding
    const labelEvery = Math.max(1, Math.floor(data.length / 10));
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(
        d3.axisBottom(x)
          .tickValues(data.filter((_, i) => i % labelEvery === 0).map((d) => d.date))
          .tickFormat((d) => {
            const date = new Date(d);
            return d3.timeFormat('%b %d')(date);
          }),
      )
      .call((axis) => {
        axis.select('.domain').remove();
        axis.selectAll('.tick line').remove();
        axis.selectAll('.tick text')
          .attr('fill', '#555b6e')
          .attr('font-size', '9px')
          .attr('font-family', "'JetBrains Mono', monospace");
      });

    // Y axis
    g.append('g')
      .call(
        d3.axisLeft(y)
          .ticks(5)
          .tickFormat((d) => `${d}%`),
      )
      .call((axis) => {
        axis.select('.domain').remove();
        axis.selectAll('.tick line').remove();
        axis.selectAll('.tick text')
          .attr('fill', '#555b6e')
          .attr('font-size', '9px')
          .attr('font-family', "'JetBrains Mono', monospace");
      });

  }, [data, propWidth, height]);

  return (
    <div ref={containerRef} style={{ width: '100%', overflow: 'hidden' }}>
      <svg ref={svgRef} />
    </div>
  );
}
