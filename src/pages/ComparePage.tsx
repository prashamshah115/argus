import { useState, useEffect, useRef, useCallback } from 'react';
import * as d3 from 'd3';
import './ComparePage.css';
import { getOHLCVMulti, getReturns, searchTickers, getLatestPrices, getCorrelationMatrix } from '../lib/sdk';
import type { OHLCVBar, ReturnData, LatestPrice, UniverseEntry, CorrelationPair } from '@dataplat/sdk';
import { formatCurrency, formatPercent, normalizeToBase100 } from '@dataplat/sdk';
import { X, Plus } from 'lucide-react';

const PERIODS: { label: string; days: number }[] = [
  { label: '1M', days: 30 },
  { label: '3M', days: 90 },
  { label: '6M', days: 180 },
  { label: 'YTD', days: 365 },
  { label: '1Y', days: 365 },
];

const COLORS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)',
  'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)',
];

export function ComparePage() {
  const [tickers, setTickers] = useState<string[]>(['AAPL', 'MSFT', 'NVDA', 'GOOGL']);
  const [addInput, setAddInput] = useState('');
  const [suggestions, setSuggestions] = useState<UniverseEntry[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [period, setPeriod] = useState(180);
  const [chartData, setChartData] = useState<Record<string, OHLCVBar[]>>({});
  const [prices, setPrices] = useState<LatestPrice[]>([]);
  const [corrData, setCorrData] = useState<CorrelationPair[]>([]);
  const [loading, setLoading] = useState(true);

  const start = new Date(Date.now() - period * 86400000).toISOString().slice(0, 10);
  const end = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    if (tickers.length === 0) { setLoading(false); return; }
    setLoading(true);
    Promise.all([
      getOHLCVMulti({ tickers, interval: '1d', start }),
      getLatestPrices(tickers),
      getCorrelationMatrix(tickers, period),
    ]).then(([bars, p, corr]) => {
      setCorrData(corr);
      const grouped: Record<string, OHLCVBar[]> = {};
      for (const bar of bars) {
        if (!grouped[bar.ticker]) grouped[bar.ticker] = [];
        grouped[bar.ticker]!.push(bar);
      }
      setChartData(grouped);
      setPrices(p);
    }).catch((err) => console.error('Compare load failed:', err))
      .finally(() => setLoading(false));
  }, [tickers, period]);

  // Ticker search
  useEffect(() => {
    if (addInput.length < 1) { setSuggestions([]); return; }
    const timeout = setTimeout(() => {
      searchTickers(addInput, 6).then((r) => {
        setSuggestions(r.filter((s) => !tickers.includes(s.ticker)));
        setShowSuggestions(true);
      });
    }, 150);
    return () => clearTimeout(timeout);
  }, [addInput, tickers]);

  function addTicker(t: string) {
    if (!tickers.includes(t) && tickers.length < 8) {
      setTickers([...tickers, t]);
    }
    setAddInput('');
    setShowSuggestions(false);
  }

  function removeTicker(t: string) {
    setTickers(tickers.filter((x) => x !== t));
  }

  return (
    <div className="compare-page">
      <div className="compare-header">
        <h1 className="compare-title">Compare</h1>
        <div className="period-selector">
          {PERIODS.map((p) => (
            <button key={p.label} className={`period-btn ${period === p.days ? 'active' : ''}`} onClick={() => setPeriod(p.days)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Ticker pills + add */}
      <div className="ticker-bar">
        {tickers.map((t, i) => (
          <div key={t} className="ticker-pill" style={{ borderColor: COLORS[i % COLORS.length] }}>
            <span className="pill-dot" style={{ background: COLORS[i % COLORS.length] }} />
            <span className="pill-ticker">{t}</span>
            <button className="pill-remove" onClick={() => removeTicker(t)}><X size={12} /></button>
          </div>
        ))}
        {tickers.length < 8 && (
          <div className="add-ticker-wrap">
            <div className="add-ticker-input-wrap">
              <Plus size={12} className="add-icon" />
              <input
                className="add-ticker-input"
                placeholder="Add ticker"
                value={addInput}
                onChange={(e) => setAddInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => { if (e.key === 'Enter' && addInput.trim()) addTicker(addInput.trim()); }}
                onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true); }}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              />
            </div>
            {showSuggestions && suggestions.length > 0 && (
              <div className="add-dropdown">
                {suggestions.map((s) => (
                  <button key={s.ticker} className="add-result" onMouseDown={() => addTicker(s.ticker)}>
                    <span className="add-r-ticker">{s.ticker}</span>
                    <span className="add-r-name">{s.name.slice(0, 25)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Performance Chart */}
      <div className="card compare-chart-card">
        <div className="section-label">INDEXED PERFORMANCE · BASE 100</div>
        {loading ? (
          <div className="empty-state">Loading...</div>
        ) : (
          <PerformanceChart data={chartData} tickers={tickers} colors={COLORS} height={400} />
        )}
      </div>

      {/* Returns Table */}
      <div className="card">
        <div className="section-label">LATEST PRICES</div>
        <table className="compare-tbl">
          <thead>
            <tr>
              <th className="cmp-th"></th>
              <th className="cmp-th">Ticker</th>
              <th className="cmp-th r">Price</th>
              <th className="cmp-th r">Change</th>
              <th className="cmp-th r">Volume</th>
            </tr>
          </thead>
          <tbody>
            {prices.map((p, i) => (
              <tr key={p.ticker} className="cmp-row">
                <td className="cmp-td"><span className="pill-dot" style={{ background: COLORS[i % COLORS.length] }} /></td>
                <td className="cmp-td cmp-ticker">{p.ticker}</td>
                <td className="cmp-td r mono">{formatCurrency(p.close)}</td>
                <td className={`cmp-td r mono ${p.changePct >= 0 ? 'up' : 'down'}`}>{formatPercent(p.changePct)}</td>
                <td className="cmp-td r mono dim">{(p.volume / 1e6).toFixed(1)}M</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Correlation Matrix */}
      {corrData.length > 0 && tickers.length >= 2 && (
        <div className="card">
          <div className="section-label">CORRELATION MATRIX · {period}D</div>
          <CorrelationHeatmap data={corrData} tickers={tickers} colors={COLORS} />
        </div>
      )}
    </div>
  );
}

// ── Performance Chart ──────────────────────────────────────────────

function PerformanceChart({ data, tickers, colors, height }: {
  data: Record<string, OHLCVBar[]>; tickers: string[]; colors: string[]; height: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || tickers.length === 0) return;
    const width = container.clientWidth;
    const m = { top: 16, right: 60, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    // Normalize all series to base 100
    const normalized: { ticker: string; bars: OHLCVBar[] }[] = tickers
      .filter((t) => data[t] && data[t]!.length > 1)
      .map((t) => ({ ticker: t, bars: normalizeToBase100(data[t]!) }));

    if (normalized.length === 0) return;

    // Build a unified date axis from all tickers
    const allDatesSet = new Set<string>();
    for (const n of normalized) for (const b of n.bars) allDatesSet.add(b.time.slice(0, 10));
    const allDates = [...allDatesSet].sort();

    const x = d3.scaleLinear().domain([0, allDates.length - 1]).range([0, iW]);
    const dateToIdx = new Map(allDates.map((d, i) => [d, i]));

    const allVals = normalized.flatMap((n) => n.bars.map((b) => b.close));
    const y = d3.scaleLinear().domain(d3.extent(allVals) as [number, number]).range([iH, 0]).nice();

    // Grid
    y.ticks(6).forEach((t) => {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t))
        .attr('stroke', '#1c2028').attr('stroke-width', 0.5);
    });

    // 100 baseline
    g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(100)).attr('y2', y(100))
      .attr('stroke', '#252a36').attr('stroke-width', 1).attr('stroke-dasharray', '4,3');

    // CSS variable colors need to be resolved
    const colorMap: Record<string, string> = {
      'var(--chart-1)': '#5b8cff', 'var(--chart-2)': '#a78bfa', 'var(--chart-3)': '#34d399',
      'var(--chart-4)': '#fbbf24', 'var(--chart-5)': '#f87171', 'var(--chart-6)': '#fb923c',
      'var(--chart-7)': '#38bdf8', 'var(--chart-8)': '#e879f9',
    };

    normalized.forEach((n, idx) => {
      const color = colorMap[colors[idx % colors.length]!] ?? '#5b8cff';
      const line = d3.line<OHLCVBar>()
        .defined((d) => dateToIdx.has(d.time.slice(0, 10)))
        .x((d) => x(dateToIdx.get(d.time.slice(0, 10)) ?? 0) as number)
        .y((d) => y(d.close))
        .curve(d3.curveMonotoneX);

      g.append('path').datum(n.bars).attr('d', line)
        .attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2);

      // End label
      const last = n.bars.at(-1);
      if (last) {
        const lastX = x(dateToIdx.get(last.time.slice(0, 10)) ?? allDates.length - 1) as number;
        g.append('text')
          .attr('x', iW + 6).attr('y', y(last.close) + 3)
          .attr('fill', color).attr('font-size', '10px').attr('font-weight', '600')
          .attr('font-family', "'JetBrains Mono', monospace")
          .text(`${n.ticker} ${last.close.toFixed(0)}`);
      }
    });

    // Y axis
    g.append('g').call(d3.axisLeft(y).ticks(6).tickFormat((d) => `${d}`))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });

    // X axis — use unified date array
    const labelEvery = Math.max(1, Math.floor(allDates.length / 8));
    const xAxis = g.append('g').attr('transform', `translate(0,${iH})`);
    allDates.forEach((d, i) => { if (i % labelEvery !== 0) return;
      xAxis.append('text').attr('x', x(i) as number).attr('y', 16).attr('text-anchor', 'middle')
        .attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace")
        .text(d.slice(5, 10)); });

  }, [data, tickers, colors, height]);

  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

// ── Correlation Heatmap ─────────────────────────────────────────────

function CorrelationHeatmap({ data, tickers, colors }: {
  data: CorrelationPair[]; tickers: string[]; colors: string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length === 0 || tickers.length < 2) return;

    const size = Math.min(container.clientWidth, 500);
    const m = { top: 40, right: 20, bottom: 20, left: 60 };
    const iS = size - m.left - m.right;
    const cellSize = iS / tickers.length;

    const svgSel = d3.select(svg).attr('width', size).attr('height', size);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    // Build NxN matrix
    const matrix = new Map<string, number>();
    for (const d of data) {
      matrix.set(`${d.tickerA}:${d.tickerB}`, d.correlation);
      matrix.set(`${d.tickerB}:${d.tickerA}`, d.correlation);
    }
    for (const t of tickers) matrix.set(`${t}:${t}`, 1);

    const colorScale = d3.scaleLinear<string>()
      .domain([-1, 0, 1])
      .range(['#ef4444', '#1c2028', '#34d399']);

    // Cells
    for (let i = 0; i < tickers.length; i++) {
      for (let j = 0; j < tickers.length; j++) {
        const corr = matrix.get(`${tickers[i]}:${tickers[j]}`) ?? 0;
        g.append('rect')
          .attr('x', j * cellSize).attr('y', i * cellSize)
          .attr('width', cellSize - 2).attr('height', cellSize - 2)
          .attr('rx', 3).attr('fill', colorScale(corr));

        if (cellSize > 35) {
          g.append('text')
            .attr('x', j * cellSize + cellSize / 2 - 1)
            .attr('y', i * cellSize + cellSize / 2)
            .attr('text-anchor', 'middle').attr('dominant-baseline', 'central')
            .attr('fill', Math.abs(corr) > 0.5 ? '#e8eaf0' : '#8b90a0')
            .attr('font-size', '11px').attr('font-weight', '600')
            .attr('font-family', "'JetBrains Mono', monospace")
            .text(corr.toFixed(2));
        }
      }
    }

    // Row labels (left)
    tickers.forEach((t, i) => {
      g.append('text')
        .attr('x', -6).attr('y', i * cellSize + cellSize / 2)
        .attr('text-anchor', 'end').attr('dominant-baseline', 'central')
        .attr('fill', '#e8eaf0').attr('font-size', '10px').attr('font-weight', '600')
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(t);
    });

    // Column labels (top)
    tickers.forEach((t, i) => {
      g.append('text')
        .attr('x', i * cellSize + cellSize / 2 - 1).attr('y', -8)
        .attr('text-anchor', 'middle')
        .attr('fill', '#e8eaf0').attr('font-size', '10px').attr('font-weight', '600')
        .attr('font-family', "'JetBrains Mono', monospace")
        .text(t);
    });
  }, [data, tickers, colors]);

  return <div ref={ref} style={{ width: '100%', display: 'flex', justifyContent: 'center' }}><svg ref={svgRef} /></div>;
}
