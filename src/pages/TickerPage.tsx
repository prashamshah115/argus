import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { createChart, type IChartApi, ColorType } from 'lightweight-charts';
import * as d3 from 'd3';
import './TickerPage.css';
import { getOHLCV, getTicker, getFinancials, getDividends, getSplits, getOHLCVMulti } from '../lib/sdk';
import type { OHLCVBar, OHLCVInterval, UniverseEntry, Financial, Dividend, StockSplit } from '@dataplat/sdk';
import {
  formatCurrency, formatPercent, formatLargeNumber, formatDate,
  computeSMA, computeEMA, computeBollingerBands,
} from '@dataplat/sdk';
import { TrendingUp, BarChart3, DollarSign, GitBranch, LineChart } from 'lucide-react';

type TickerTab = 'overview' | 'financials' | 'dividends' | 'relative';

const INTERVALS: { label: string; value: OHLCVInterval }[] = [
  { label: '1m', value: '1m' }, { label: '5m', value: '5m' },
  { label: '15m', value: '15m' }, { label: '1H', value: '1h' }, { label: '1D', value: '1d' },
];

function defaultStart(interval: OHLCVInterval): string {
  const now = new Date();
  switch (interval) {
    case '1m': now.setDate(now.getDate() - 3); break;
    case '5m': now.setDate(now.getDate() - 7); break;
    case '15m': now.setDate(now.getDate() - 14); break;
    case '1h': now.setMonth(now.getMonth() - 2); break;
    case '1d': now.setFullYear(now.getFullYear() - 1); break;
  }
  return now.toISOString().slice(0, 10);
}

export function TickerPage() {
  const { ticker } = useParams<{ ticker: string }>();
  const [interval, setInterval_] = useState<OHLCVInterval>('1d');
  const [bars, setBars] = useState<OHLCVBar[]>([]);
  const [info, setInfo] = useState<UniverseEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TickerTab>('overview');

  // Overlays
  const [showSMA20, setShowSMA20] = useState(false);
  const [showSMA50, setShowSMA50] = useState(false);
  const [showSMA200, setShowSMA200] = useState(false);
  const [showEMA12, setShowEMA12] = useState(false);
  const [showBB, setShowBB] = useState(false);

  // Tab data
  const [financials, setFinancials] = useState<Financial[]>([]);
  const [dividends, setDividends] = useState<Dividend[]>([]);
  const [splits, setSplits] = useState<StockSplit[]>([]);
  const [relativeBars, setRelativeBars] = useState<{ ticker: OHLCVBar[]; spy: OHLCVBar[] }>({ ticker: [], spy: [] });

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  // Fetch price data
  useEffect(() => {
    if (!ticker) return;
    setLoading(true);
    const start = defaultStart(interval);
    Promise.all([
      getOHLCV({ ticker, interval, start }),
      getTicker(ticker),
    ]).then(([ohlcv, tickerInfo]) => {
      setBars(ohlcv);
      setInfo(tickerInfo);
    }).catch((err) => console.error('TickerPage load failed:', err))
      .finally(() => setLoading(false));
  }, [ticker, interval]);

  // Fetch tab data
  useEffect(() => {
    if (!ticker) return;
    Promise.all([
      getFinancials({ ticker, limit: 40 }),
      getDividends(ticker),
      getSplits(ticker),
      getOHLCVMulti({ tickers: [ticker, 'SPY'], interval: '1d', start: new Date(Date.now() - 365 * 86400000).toISOString().slice(0, 10) }),
    ]).then(([fin, div, spl, relBars]) => {
      setFinancials(fin);
      setDividends(div);
      setSplits(spl);
      const grouped: Record<string, OHLCVBar[]> = {};
      for (const b of relBars) { if (!grouped[b.ticker]) grouped[b.ticker] = []; grouped[b.ticker]!.push(b); }
      setRelativeBars({ ticker: grouped[ticker] ?? [], spy: grouped['SPY'] ?? [] });
    }).catch((err) => console.error('Tab data load failed:', err));
  }, [ticker]);

  // Chart
  useEffect(() => {
    const container = chartContainerRef.current;
    if (!container || bars.length === 0) return;
    if (chartRef.current) { chartRef.current.remove(); chartRef.current = null; }

    const chart = createChart(container, {
      width: container.clientWidth, height: 480,
      layout: { background: { type: ColorType.Solid, color: '#111318' }, textColor: '#8b90a0', fontFamily: "'JetBrains Mono', monospace", fontSize: 10 },
      grid: { vertLines: { color: '#1c2028' }, horzLines: { color: '#1c2028' } },
      crosshair: { vertLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' }, horzLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' } },
      timeScale: { borderColor: '#252a36', timeVisible: interval !== '1d', secondsVisible: false },
      rightPriceScale: { borderColor: '#252a36' },
    });
    chartRef.current = chart;

    const toTime = (b: OHLCVBar) => (interval === '1d' ? b.time.slice(0, 10) : Math.floor(new Date(b.time).getTime() / 1000)) as import('lightweight-charts').Time;
    const seen = new Set<string | number>();
    const deduped = bars.filter((b) => { const t = toTime(b); if (seen.has(t as string | number)) return false; seen.add(t as string | number); return true; });

    const candles = chart.addCandlestickSeries({ upColor: '#34d399', downColor: '#f87171', borderDownColor: '#f87171', borderUpColor: '#34d399', wickDownColor: '#f87171', wickUpColor: '#34d399' });
    candles.setData(deduped.map((b) => ({ time: toTime(b), open: b.open, high: b.high, low: b.low, close: b.close })));

    const vol = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: 'volume' });
    chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
    vol.setData(deduped.map((b) => ({ time: toTime(b), value: Number(b.volume), color: b.close >= b.open ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)' })));

    // Overlays
    const addLine = (data: { time: string; value: number }[], color: string, dash = false) => {
      const s = chart.addLineSeries({ color, lineWidth: 1, lineStyle: dash ? 2 : 0, crosshairMarkerVisible: false, priceLineVisible: false, lastValueVisible: false });
      const dedupSet = new Set<string | number>();
      s.setData(data.filter((d) => { const t = toTime({ time: d.time } as OHLCVBar); if (dedupSet.has(t as string | number)) return false; dedupSet.add(t as string | number); return true; })
        .map((d) => ({ time: toTime({ time: d.time } as OHLCVBar), value: d.value })));
    };

    if (showSMA20) addLine(computeSMA(bars, 20), '#5b8cff');
    if (showSMA50) addLine(computeSMA(bars, 50), '#fbbf24');
    if (showSMA200) addLine(computeSMA(bars, 200), '#e879f9');
    if (showEMA12) addLine(computeEMA(bars, 12), '#38bdf8', true);
    if (showBB) {
      const bb = computeBollingerBands(bars, 20, 2);
      addLine(bb.map((b) => ({ time: b.time, value: b.upper })), '#a78bfa', true);
      addLine(bb.map((b) => ({ time: b.time, value: b.middle })), '#a78bfa');
      addLine(bb.map((b) => ({ time: b.time, value: b.lower })), '#a78bfa', true);
    }

    chart.timeScale().fitContent();
    const ro = new ResizeObserver((entries) => { for (const e of entries) chart.applyOptions({ width: e.contentRect.width }); });
    ro.observe(container);
    return () => { ro.disconnect(); chart.remove(); chartRef.current = null; };
  }, [bars, interval, showSMA20, showSMA50, showSMA200, showEMA12, showBB]);

  const lastBar = bars.at(-1);
  const prevBar = bars.at(-2);
  const changePct = lastBar && prevBar && prevBar.close > 0 ? ((lastBar.close - prevBar.close) / prevBar.close) * 100 : 0;

  // Latest financials for overview
  const latestFin = financials[0];
  const latestAnnual = financials.find((f) => f.timeframe === 'annual') ?? latestFin;

  return (
    <div className="ticker-page">
      {/* Header */}
      <div className="ticker-header">
        <div className="ticker-info">
          <div className="ticker-name">{info?.name ?? ticker} · {info?.exchange ?? ''}</div>
          <div className="ticker-price-row">
            <span className="ticker-big-price">{lastBar ? formatCurrency(lastBar.close) : '—'}</span>
            {lastBar && <span className={`ticker-change ${changePct >= 0 ? 'up' : 'down'}`}>{changePct >= 0 ? '▲' : '▼'} {formatPercent(changePct)}</span>}
          </div>
        </div>
        <div className="ticker-stats">
          {info?.marketCap != null && <div className="ticker-stat"><div className="ticker-stat-label">Mkt Cap</div><div className="ticker-stat-value">{formatLargeNumber(info.marketCap)}</div></div>}
          {latestFin?.dilutedEps != null && <div className="ticker-stat"><div className="ticker-stat-label">EPS</div><div className="ticker-stat-value">${latestFin.dilutedEps.toFixed(2)}</div></div>}
          {latestAnnual?.revenue != null && <div className="ticker-stat"><div className="ticker-stat-label">Revenue</div><div className="ticker-stat-value">{formatLargeNumber(latestAnnual.revenue)}</div></div>}
          {info?.totalEmployees != null && <div className="ticker-stat"><div className="ticker-stat-label">Employees</div><div className="ticker-stat-value">{formatLargeNumber(info.totalEmployees)}</div></div>}
        </div>
      </div>

      {/* Controls */}
      <div className="ticker-controls">
        <div className="interval-group">
          {INTERVALS.map((item) => (
            <button key={item.value} className={`interval-btn ${interval === item.value ? 'active' : ''}`} onClick={() => setInterval_(item.value)}>{item.label}</button>
          ))}
        </div>
        <div className="overlay-group">
          <TrendingUp size={13} style={{ color: 'var(--text-muted)', marginRight: 2 }} />
          {[
            { label: 'SMA 20', active: showSMA20, toggle: () => setShowSMA20((v) => !v), color: '#5b8cff' },
            { label: 'SMA 50', active: showSMA50, toggle: () => setShowSMA50((v) => !v), color: '#fbbf24' },
            { label: 'SMA 200', active: showSMA200, toggle: () => setShowSMA200((v) => !v), color: '#e879f9' },
            { label: 'EMA 12', active: showEMA12, toggle: () => setShowEMA12((v) => !v), color: '#38bdf8' },
            { label: 'BB', active: showBB, toggle: () => setShowBB((v) => !v), color: '#a78bfa' },
          ].map((ind) => (
            <button key={ind.label} className="overlay-btn" onClick={ind.toggle}
              style={{ border: ind.active ? `1px solid ${ind.color}` : '1px solid var(--border)', background: ind.active ? `${ind.color}15` : 'transparent', color: ind.active ? ind.color : 'var(--text-muted)' }}>
              {ind.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="chart-card">
        {loading ? <div className="chart-placeholder">Loading...</div> : bars.length === 0 ? <div className="chart-placeholder">No data for {ticker}</div> : <div ref={chartContainerRef} />}
      </div>

      {/* Tabs */}
      <div className="ticker-tabs">
        {([
          { key: 'overview', label: 'Overview', icon: BarChart3 },
          { key: 'financials', label: 'Financials', icon: DollarSign },
          { key: 'dividends', label: 'Dividends', icon: GitBranch },
          { key: 'relative', label: 'vs SPY', icon: LineChart },
        ] as const).map((t) => (
          <button key={t.key} className={`ticker-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            <t.icon size={13} /> {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && <OverviewTab info={info} financials={latestAnnual} dividends={dividends} lastPrice={lastBar?.close} />}
      {tab === 'financials' && <FinancialsTab financials={financials} />}
      {tab === 'dividends' && <DividendsTab dividends={dividends} splits={splits} />}
      {tab === 'relative' && <RelativeTab ticker={ticker ?? ''} tickerBars={relativeBars.ticker} spyBars={relativeBars.spy} />}
    </div>
  );
}

// ── Overview Tab ────────────────────────────────────────────────────

function OverviewTab({ info, financials, dividends, lastPrice }: {
  info: UniverseEntry | null; financials: Financial | undefined; dividends: Dividend[]; lastPrice?: number;
}) {
  const annualDiv = dividends.filter((d) => new Date(d.exDividendDate) > new Date(Date.now() - 365 * 86400000));
  const divYield = lastPrice && annualDiv.length > 0
    ? (annualDiv.reduce((s, d) => s + d.cashAmount, 0) / lastPrice) * 100 : null;

  const grossMargin = financials?.revenue && financials.grossProfit != null ? (financials.grossProfit / financials.revenue * 100) : null;
  const netMargin = financials?.revenue && financials.netIncome != null ? (financials.netIncome / financials.revenue * 100) : null;
  const pe = lastPrice && financials?.dilutedEps && financials.dilutedEps > 0 ? lastPrice / financials.dilutedEps : null;

  return (
    <div className="tab-card">
      <div className="section-label">KEY STATISTICS</div>
      <div className="overview-grid">
        <OvItem label="Market Cap" value={info?.marketCap != null ? formatLargeNumber(info.marketCap) : '—'} />
        <OvItem label="P/E Ratio" value={pe != null ? pe.toFixed(1) : '—'} />
        <OvItem label="EPS (Diluted)" value={financials?.dilutedEps != null ? `$${financials.dilutedEps.toFixed(2)}` : '—'} />
        <OvItem label="Revenue (Annual)" value={financials?.revenue != null ? formatLargeNumber(financials.revenue) : '—'} />
        <OvItem label="Net Income" value={financials?.netIncome != null ? formatLargeNumber(financials.netIncome) : '—'} up={financials?.netIncome != null ? financials.netIncome > 0 : undefined} />
        <OvItem label="Gross Margin" value={grossMargin != null ? `${grossMargin.toFixed(1)}%` : '—'} up={grossMargin != null ? grossMargin > 40 : undefined} />
        <OvItem label="Net Margin" value={netMargin != null ? `${netMargin.toFixed(1)}%` : '—'} up={netMargin != null ? netMargin > 0 : undefined} />
        <OvItem label="Dividend Yield" value={divYield != null ? `${divYield.toFixed(2)}%` : '—'} />
        <OvItem label="Sector" value={info?.sicDescription?.slice(0, 30) ?? '—'} plain />
        <OvItem label="Exchange" value={info?.exchange ?? '—'} plain />
        <OvItem label="Employees" value={info?.totalEmployees != null ? formatLargeNumber(info.totalEmployees) : '—'} plain />
        <OvItem label="Listed" value={info?.listDate ?? '—'} plain />
      </div>
      {info?.description && (
        <div style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
          {info.description.slice(0, 500)}{info.description.length > 500 ? '...' : ''}
        </div>
      )}
    </div>
  );
}

function OvItem({ label, value, up, plain }: { label: string; value: string; up?: boolean; plain?: boolean }) {
  const cls = plain ? '' : up === true ? ' up' : up === false ? ' down' : '';
  return <div className="ov-item"><div className="ov-label">{label}</div><div className={`ov-value${cls}`}>{value}</div></div>;
}

// ── Financials Tab ─────────────────────────────────────────────────

function FinancialsTab({ financials }: { financials: Financial[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const hasQuarterly = financials.some((f) => f.timeframe === 'quarterly');
  const quarterly = [...financials].filter((f) => f.timeframe === (hasQuarterly ? 'quarterly' : 'annual')).reverse().slice(-12);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || quarterly.length === 0) return;
    const width = container.clientWidth; const height = 300;
    const m = { top: 16, right: 12, bottom: 40, left: 60 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3.scaleBand<string>().domain(quarterly.map((f) => `${f.fiscalYear} ${f.fiscalPeriod}`)).range([0, iW]).padding(0.2);
    const maxVal = d3.max(quarterly, (f) => Math.max(f.revenue ?? 0, Math.abs(f.netIncome ?? 0))) ?? 1;
    const y = d3.scaleLinear().domain([Math.min(0, d3.min(quarterly, (f) => f.netIncome ?? 0) ?? 0), maxVal]).range([iH, 0]).nice();

    y.ticks(5).forEach((t) => { g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5); });

    const halfBand = x.bandwidth() / 2;
    quarterly.forEach((f) => {
      const bx = x(`${f.fiscalYear} ${f.fiscalPeriod}`) ?? 0;
      if (f.revenue != null) {
        g.append('rect').attr('x', bx).attr('width', halfBand - 2).attr('y', y(f.revenue)).attr('height', iH - y(f.revenue))
          .attr('rx', 2).attr('fill', '#5b8cff').attr('opacity', 0.8);
      }
      if (f.netIncome != null) {
        const ni = f.netIncome;
        g.append('rect').attr('x', bx + halfBand + 2).attr('width', halfBand - 2)
          .attr('y', ni >= 0 ? y(ni) : y(0)).attr('height', Math.abs(y(ni) - y(0)))
          .attr('rx', 2).attr('fill', ni >= 0 ? '#34d399' : '#f87171').attr('opacity', 0.8);
      }
    });

    // Legend
    const leg = g.append('g').attr('transform', `translate(0,-6)`);
    [{ c: '#5b8cff', l: 'Revenue' }, { c: '#34d399', l: 'Net Income' }].forEach((item, i) => {
      leg.append('rect').attr('x', i * 90).attr('y', 0).attr('width', 10).attr('height', 3).attr('rx', 1).attr('fill', item.c);
      leg.append('text').attr('x', i * 90 + 14).attr('y', 4).attr('fill', '#8b90a0').attr('font-size', '9px').attr('font-family', "'DM Sans', sans-serif").text(item.l);
    });

    g.append('g').attr('transform', `translate(0,${iH})`).call(d3.axisBottom(x)).call((a) => {
      a.select('.domain').remove(); a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace").attr('transform', 'rotate(-35)').attr('text-anchor', 'end');
    });
    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => formatLargeNumber(Number(d)))).call((a) => {
      a.select('.domain').remove(); a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace");
    });
  }, [quarterly]);

  return (
    <div className="tab-card">
      <div className="section-label">REVENUE & NET INCOME · {hasQuarterly ? 'QUARTERLY' : 'ANNUAL'}</div>
      {quarterly.length === 0 ? <div style={{ color: 'var(--text-muted)', padding: 24 }}>No financial data available</div> : (
        <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>
      )}
    </div>
  );
}

// ── Dividends Tab ──────────────────────────────────────────────────

function DividendsTab({ dividends, splits }: { dividends: Dividend[]; splits: StockSplit[] }) {
  return (
    <div className="tab-card">
      <div className="section-label">DIVIDEND HISTORY</div>
      {dividends.length === 0 ? <div style={{ color: 'var(--text-muted)', padding: 24 }}>No dividend history</div> : (
        <table className="div-table">
          <thead><tr><th>Ex-Date</th><th>Pay Date</th><th className="r">Amount</th><th>Type</th><th>Freq</th></tr></thead>
          <tbody>
            {dividends.slice(0, 20).map((d, i) => (
              <tr key={i}>
                <td>{formatDate(d.exDividendDate)}</td>
                <td>{d.payDate ? formatDate(d.payDate) : '—'}</td>
                <td className="r" style={{ color: 'var(--green)' }}>${d.cashAmount.toFixed(4)}</td>
                <td style={{ color: 'var(--text-muted)' }}>{d.dividendType}</td>
                <td style={{ color: 'var(--text-muted)' }}>{d.frequency}x/yr</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {splits.length > 0 && (
        <>
          <div className="section-label" style={{ marginTop: 20 }}>STOCK SPLITS</div>
          <table className="div-table">
            <thead><tr><th>Date</th><th className="r">Ratio</th></tr></thead>
            <tbody>
              {splits.map((s, i) => (
                <tr key={i}>
                  <td>{formatDate(s.executionDate)}</td>
                  <td className="r" style={{ color: 'var(--chart-7)' }}>{s.splitTo}:{s.splitFrom}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

// ── Relative Performance Tab ───────────────────────────────────────

function RelativeTab({ ticker, tickerBars, spyBars }: { ticker: string; tickerBars: OHLCVBar[]; spyBars: OHLCVBar[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || tickerBars.length < 2 || spyBars.length < 2) return;
    const width = container.clientWidth; const height = 300;
    const m = { top: 16, right: 70, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;

    // Align by date
    const spyMap = new Map(spyBars.map((b) => [b.time.slice(0, 10), b]));
    const aligned: { date: string; tickerClose: number; spyClose: number }[] = [];
    for (const b of tickerBars) {
      const d = b.time.slice(0, 10);
      const s = spyMap.get(d);
      if (s) aligned.push({ date: d, tickerClose: b.close, spyClose: s.close });
    }
    if (aligned.length < 2) return;

    const tBase = aligned[0]!.tickerClose;
    const sBase = aligned[0]!.spyClose;
    const indexed = aligned.map((a) => ({
      date: a.date,
      ticker: (a.tickerClose / tBase) * 100,
      spy: (a.spyClose / sBase) * 100,
    }));

    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);

    const x = d3.scaleLinear().domain([0, indexed.length - 1]).range([0, iW]);
    const allVals = indexed.flatMap((d) => [d.ticker, d.spy]);
    const y = d3.scaleLinear().domain(d3.extent(allVals) as [number, number]).range([iH, 0]).nice();

    y.ticks(5).forEach((t) => { g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5); });
    g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(100)).attr('y2', y(100)).attr('stroke', '#252a36').attr('stroke-width', 1).attr('stroke-dasharray', '4,3');

    // Ticker line
    g.append('path').datum(indexed).attr('d', d3.line<typeof indexed[0]>().x((_, i) => x(i) as number).y((d) => y(d.ticker)).curve(d3.curveMonotoneX))
      .attr('fill', 'none').attr('stroke', '#5b8cff').attr('stroke-width', 2);
    // SPY line
    g.append('path').datum(indexed).attr('d', d3.line<typeof indexed[0]>().x((_, i) => x(i) as number).y((d) => y(d.spy)).curve(d3.curveMonotoneX))
      .attr('fill', 'none').attr('stroke', '#fbbf24').attr('stroke-width', 2);

    // End labels
    const lastT = indexed.at(-1)!;
    g.append('text').attr('x', iW + 6).attr('y', y(lastT.ticker) + 3).attr('fill', '#5b8cff').attr('font-size', '10px').attr('font-weight', '600').attr('font-family', "'JetBrains Mono', monospace").text(`${ticker} ${lastT.ticker.toFixed(0)}`);
    g.append('text').attr('x', iW + 6).attr('y', y(lastT.spy) + 3).attr('fill', '#fbbf24').attr('font-size', '10px').attr('font-weight', '600').attr('font-family', "'JetBrains Mono', monospace").text(`SPY ${lastT.spy.toFixed(0)}`);

    // Legend
    const leg = g.append('g').attr('transform', 'translate(0,-6)');
    [{ c: '#5b8cff', l: ticker }, { c: '#fbbf24', l: 'SPY' }].forEach((item, i) => {
      leg.append('rect').attr('x', i * 70).attr('y', 0).attr('width', 10).attr('height', 3).attr('rx', 1).attr('fill', item.c);
      leg.append('text').attr('x', i * 70 + 14).attr('y', 4).attr('fill', '#8b90a0').attr('font-size', '9px').attr('font-family', "'DM Sans', sans-serif").text(item.l);
    });

    g.append('g').call(d3.axisLeft(y).ticks(5)).call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });
    const labelEvery = Math.max(1, Math.floor(indexed.length / 8));
    const xAxis = g.append('g').attr('transform', `translate(0,${iH})`);
    indexed.forEach((d, i) => { if (i % labelEvery !== 0) return;
      xAxis.append('text').attr('x', x(i) as number).attr('y', 16).attr('text-anchor', 'middle').attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace").text(d.date.slice(5)); });
  }, [ticker, tickerBars, spyBars]);

  return (
    <div className="tab-card">
      <div className="section-label">RELATIVE PERFORMANCE VS SPY · 1 YEAR · BASE 100</div>
      {tickerBars.length < 2 ? <div style={{ color: 'var(--text-muted)', padding: 24 }}>Insufficient data</div> : (
        <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>
      )}
    </div>
  );
}
