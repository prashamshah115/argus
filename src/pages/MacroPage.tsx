import { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import './MacroPage.css';
import {
  getTreasuryYields,
  getYieldCurve,
  getInflation,
  getLaborMarket,
  getInflationExpectations,
} from '../lib/sdk';
import type {
  TreasuryYield,
  YieldCurvePoint,
  InflationData,
  LaborMarketData,
  InflationExpectation,
} from '@dataplat/sdk';

export function MacroPage() {
  const [yields, setYields] = useState<TreasuryYield[]>([]);
  const [curve, setCurve] = useState<YieldCurvePoint[]>([]);
  const [curveDate, setCurveDate] = useState('');
  const [inflation, setInflation] = useState<InflationData[]>([]);
  const [labor, setLabor] = useState<LaborMarketData[]>([]);
  const [inflExp, setInflExp] = useState<InflationExpectation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getTreasuryYields({ start: '2020-01-01' }),
      getYieldCurve('2026-04-02'),
      getInflation({ start: '2000-01-01' }),
      getLaborMarket({ start: '2000-01-01' }),
      getInflationExpectations({ start: '2000-01-01' }),
    ]).then(([y, c, inf, lab, ie]) => {
      setYields(y);
      setCurve(c);
      setCurveDate('2026-04-02');
      setInflation(inf);
      setLabor(lab);
      setInflExp(ie);
    }).catch((err) => console.error('Macro load failed:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="macro-loading"><div className="pulse-bar" style={{ width: '60%' }} /></div>;
  }

  return (
    <div className="macro-page">
      <h1 className="macro-title">Macro Dashboard</h1>

      {/* Row 1: Yield Curve + Key Rates */}
      <div className="macro-row-1">
        <div className="card macro-curve-card">
          <div className="section-label">YIELD CURVE · {curveDate}</div>
          <YieldCurveChart data={curve} />
        </div>
        <div className="card macro-yields-card">
          <div className="section-label">TREASURY YIELDS · 2020–PRESENT</div>
          <MultiLineChart
            data={yields}
            series={[
              { key: 'yield2Year', label: '2Y', color: 'var(--chart-2)' },
              { key: 'yield10Year', label: '10Y', color: 'var(--chart-8)' },
              { key: 'yield30Year', label: '30Y', color: 'var(--chart-1)' },
            ]}
            xKey="date"
            height={240}
          />
        </div>
      </div>

      {/* Row 2: 2s10s Spread */}
      <div className="card">
        <div className="section-label">2s10s SPREAD · 2020–PRESENT</div>
        <SpreadChart data={yields} height={180} />
      </div>

      {/* Row 3: Small Multiples Grid */}
      <div className="macro-small-multiples">
        <div className="card">
          <div className="section-label">CPI (INFLATION)</div>
          <MacroMetricHeader data={inflation} valueKey="cpi" suffix="%" />
          <MultiLineChart data={inflation} series={[{ key: 'cpi', label: 'CPI', color: 'var(--chart-5)' }]} xKey="date" height={140} />
        </div>
        <div className="card">
          <div className="section-label">UNEMPLOYMENT RATE</div>
          <MacroMetricHeader data={labor} valueKey="unemploymentRate" suffix="%" />
          <MultiLineChart data={labor} series={[{ key: 'unemploymentRate', label: 'Unemp', color: 'var(--chart-2)' }]} xKey="date" height={140} />
        </div>
        <div className="card">
          <div className="section-label">INFLATION EXPECTATIONS · 5Y</div>
          <MacroMetricHeader data={inflExp} valueKey="model5Year" suffix="%" />
          <MultiLineChart data={inflExp} series={[{ key: 'model5Year', label: '5Y', color: 'var(--chart-6)' }]} xKey="date" height={140} />
        </div>
        <div className="card">
          <div className="section-label">INFLATION EXPECTATIONS · 1Y</div>
          <MacroMetricHeader data={inflExp} valueKey="model1Year" suffix="%" />
          <MultiLineChart data={inflExp} series={[{ key: 'model1Year', label: '1Y', color: 'var(--chart-8)' }]} xKey="date" height={140} />
        </div>
        <div className="card">
          <div className="section-label">INFLATION EXPECTATIONS · 10Y</div>
          <MacroMetricHeader data={inflExp} valueKey="model10Year" suffix="%" />
          <MultiLineChart data={inflExp} series={[{ key: 'model10Year', label: '10Y', color: 'var(--chart-7)' }]} xKey="date" height={140} />
        </div>
      </div>
    </div>
  );
}

// ── Macro Metric Header (latest value + trend arrow) ───────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function MacroMetricHeader({ data, valueKey, suffix }: {
  data: any[];
  valueKey: string;
  suffix?: string;
}) {
  const latest = data.at(-1)?.[valueKey] as number | undefined;
  const prev = data.at(-2)?.[valueKey] as number | undefined;
  const up = latest != null && prev != null ? latest > prev : undefined;
  return (
    <div className="macro-metric-header">
      <span className="macro-metric-value">
        {latest != null ? `${latest.toFixed(2)}${suffix ?? ''}` : '—'}
      </span>
      {up !== undefined && (
        <span className={`macro-metric-dir ${up ? 'up' : 'down'}`}>
          {up ? '▲' : '▼'}
        </span>
      )}
    </div>
  );
}

// ── Yield Curve Bar Chart ──────────────────────────────────────────

function YieldCurveChart({ data }: { data: YieldCurvePoint[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;
    const width = container.clientWidth; const height = 240;
    const m = { top: 12, right: 16, bottom: 28, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const validData = data.filter((d) => d.yield != null) as { maturity: string; yield: number }[];
    const x = d3.scaleBand<string>().domain(validData.map((d) => d.maturity)).range([0, iW]).padding(0.3);
    const y = d3.scaleLinear().domain([0, d3.max(validData, (d) => d.yield) ?? 5]).range([iH, 0]).nice();

    y.ticks(5).forEach((t) => {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5);
    });

    // Gradient bars
    validData.forEach((d, i) => {
      const colors = ['#34d399', '#34d399', '#5b8cff', '#5b8cff', '#a78bfa', '#a78bfa', '#e879f9'];
      g.append('rect')
        .attr('x', x(d.maturity) ?? 0).attr('width', x.bandwidth())
        .attr('y', y(d.yield)).attr('height', iH - y(d.yield))
        .attr('rx', 3).attr('fill', colors[i % colors.length] ?? '#5b8cff').attr('opacity', 0.8);

      g.append('text')
        .attr('x', (x(d.maturity) ?? 0) + x.bandwidth() / 2).attr('y', y(d.yield) - 6)
        .attr('text-anchor', 'middle').attr('fill', '#e8eaf0')
        .attr('font-size', '11px').attr('font-weight', '600').attr('font-family', "'JetBrains Mono', monospace")
        .text(`${d.yield.toFixed(2)}%`);
    });

    g.append('g').attr('transform', `translate(0,${iH})`).call(d3.axisBottom(x))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#8b90a0').attr('font-size', '10px').attr('font-family', "'JetBrains Mono', monospace"); });
  }, [data]);

  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

// ── Generic Multi-Line Chart ───────────────────────────────────────

function MultiLineChart<T extends Record<string, unknown>>({ data, series, xKey, height }: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any[];
  series: { key: string; label: string; color: string }[];
  xKey: string;
  height: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length < 2) return;
    const width = container.clientWidth;
    const m = { top: 12, right: 12, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3.scaleLinear().domain([0, data.length - 1]).range([0, iW]);

    const allVals = data.flatMap((d) => series.map((s) => d[s.key] as number | null).filter((v): v is number => v != null));
    const [yMin, yMax] = d3.extent(allVals);
    if (yMin == null || yMax == null) return; // no valid data — bail out
    const y = d3.scaleLinear().domain([yMin, yMax]).range([iH, 0]).nice();

    y.ticks(5).forEach((t) => {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5);
    });

    for (const s of series) {
      const lineData = data.map((d, i) => ({ i, v: d[s.key] as number | null })).filter((d) => d.v != null) as { i: number; v: number }[];
      const line = d3.line<{ i: number; v: number }>().x((d) => x(d.i) as number).y((d) => y(d.v)).curve(d3.curveMonotoneX);
      g.append('path').datum(lineData).attr('d', line).attr('fill', 'none').attr('stroke', s.color).attr('stroke-width', 1.5);
    }

    // Legend
    const leg = g.append('g').attr('transform', `translate(0, -2)`);
    series.forEach((s, i) => {
      const lx = i * 100;
      leg.append('rect').attr('x', lx).attr('y', 0).attr('width', 12).attr('height', 3).attr('rx', 1).attr('fill', s.color);
      leg.append('text').attr('x', lx + 16).attr('y', 4).attr('fill', '#8b90a0').attr('font-size', '9px').attr('font-family', "'DM Sans', sans-serif").text(s.label);
    });

    // Y axis
    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d}`))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });

    // X axis labels
    const labelEvery = Math.max(1, Math.floor(data.length / 6));
    const xAxis = g.append('g').attr('transform', `translate(0,${iH})`);
    data.forEach((d, i) => { if (i % labelEvery !== 0) return;
      const dateStr = String(d[xKey] ?? '');
      xAxis.append('text').attr('x', x(i) as number).attr('y', 16).attr('text-anchor', 'middle')
        .attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace")
        .text(dateStr.slice(0, 7)); });
  }, [data, series, xKey, height]);

  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

// ── 2s10s Spread Area Chart ────────────────────────────────────────

function SpreadChart({ data, height }: { data: TreasuryYield[]; height: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length < 2) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    const spreads = data
      .filter((d) => d.yield10Year != null && d.yield2Year != null)
      .map((d, i) => ({ i, date: d.date, spread: d.yield10Year! - d.yield2Year! }));

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    if (spreads.length < 2) return; // no valid spread data
    const x = d3.scaleLinear().domain([0, spreads.length - 1]).range([0, iW]);
    const [sMin, sMax] = d3.extent(spreads, (d) => d.spread);
    if (sMin == null || sMax == null) return;
    const y = d3.scaleLinear().domain([sMin, sMax]).range([iH, 0]).nice();

    // Zero line
    g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(0)).attr('y2', y(0))
      .attr('stroke', '#ef4444').attr('stroke-width', 1).attr('stroke-dasharray', '4,3').attr('opacity', 0.5);

    // Area
    const area = d3.area<typeof spreads[0]>()
      .x((d) => x(d.i) as number)
      .y0((d) => y(Math.min(d.spread, 0)))
      .y1((d) => y(Math.max(d.spread, 0)))
      .curve(d3.curveMonotoneX);

    g.append('clipPath').attr('id', 'pos-clip').append('rect').attr('x', 0).attr('y', 0).attr('width', iW).attr('height', y(0));
    g.append('clipPath').attr('id', 'neg-clip').append('rect').attr('x', 0).attr('y', y(0)).attr('width', iW).attr('height', iH - y(0));

    g.append('path').datum(spreads).attr('d', area).attr('fill', '#34d399').attr('opacity', 0.2).attr('clip-path', 'url(#pos-clip)');
    g.append('path').datum(spreads).attr('d', area).attr('fill', '#ef4444').attr('opacity', 0.2).attr('clip-path', 'url(#neg-clip)');

    // Line
    const line = d3.line<typeof spreads[0]>().x((d) => x(d.i) as number).y((d) => y(d.spread)).curve(d3.curveMonotoneX);
    g.append('path').datum(spreads).attr('d', line).attr('fill', 'none')
      .attr('stroke', '#8b90a0').attr('stroke-width', 1.5);

    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d}%`))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });

    const labelEvery = Math.max(1, Math.floor(spreads.length / 8));
    const xAxis = g.append('g').attr('transform', `translate(0,${iH})`);
    spreads.forEach((d, i) => { if (i % labelEvery !== 0) return;
      xAxis.append('text').attr('x', x(d.i) as number).attr('y', 16).attr('text-anchor', 'middle')
        .attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace")
        .text(d.date.slice(0, 7)); });
  }, [data, height]);

  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}
