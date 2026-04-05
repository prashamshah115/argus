import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import * as d3 from 'd3';
import './OptionsPage.css';
import {
  getIVGauge,
  getATMIVHistory,
  getPutCallRatio,
  getGEX,
  getIVTermStructure,
  getSkewHistory,
  getOIWalls,
  getIVSurface,
  getHVvsIV,
  getLatestPrices,
  getUnusualActivity,
  getVolumeGtOI,
  getChainTable,
  getExpirations,
} from '../lib/sdk';
import type {
  IVGauge,
  ATMIVPoint,
  PutCallRatioPoint,
  GEXPoint,
  TermStructurePoint,
  SkewPoint,
  OIWallPoint,
  IVSurfacePoint,
  UnusualContract,
  ChainRow,
} from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';
import { GEXChart } from '../components/charts/GEXChart';
import { Activity, Zap, BarChart3, Layers } from 'lucide-react';

const DEFAULT_UNDERLYING = 'SPY';
type Tab = 'analytics' | 'flow' | 'chain';

export function OptionsPage() {
  const { underlying: paramUnderlying } = useParams<{ underlying: string }>();
  const underlying = paramUnderlying?.toUpperCase() ?? DEFAULT_UNDERLYING;
  const [tab, setTab] = useState<Tab>('analytics');

  const [gauge, setGauge] = useState<IVGauge | null>(null);
  const [ivHistory, setIVHistory] = useState<ATMIVPoint[]>([]);
  const [pcRatio, setPCRatio] = useState<PutCallRatioPoint[]>([]);
  const [gex, setGEX] = useState<GEXPoint[]>([]);
  const [termStructure, setTermStructure] = useState<TermStructurePoint[]>([]);
  const [skew, setSkew] = useState<SkewPoint[]>([]);
  const [oiWalls, setOIWalls] = useState<OIWallPoint[]>([]);
  const [ivSurface, setIVSurface] = useState<IVSurfacePoint[]>([]);
  const [hviv, setHVIV] = useState<{ date: string; hv30: number; iv30: number }[]>([]);
  const [unusual, setUnusual] = useState<UnusualContract[]>([]);
  const [volGtOI, setVolGtOI] = useState<UnusualContract[]>([]);
  const [expirations, setExpirations] = useState<string[]>([]);
  const [selectedExp, setSelectedExp] = useState<string>('');
  const [chain, setChain] = useState<ChainRow[]>([]);
  const [chainLoading, setChainLoading] = useState(false);
  const [price, setPrice] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getIVGauge(underlying),
      getATMIVHistory(underlying, 365),
      getPutCallRatio(underlying, 90),
      getGEX(underlying),
      getIVTermStructure(underlying),
      getSkewHistory(underlying, 180),
      getOIWalls(underlying),
      getIVSurface({ underlying }),
      getHVvsIV(underlying, 365),
      getLatestPrices([underlying]),
      getUnusualActivity(underlying, 3, 500, 25),
      getVolumeGtOI(underlying, 500, 15),
      getExpirations(underlying),
    ]).then(([g, ih, pc, gx, ts, sk, oi, surf, hvivData, prices, unus, voi, exps]) => {
      setGauge(g);
      setIVHistory(ih);
      setPCRatio(pc);
      setGEX(gx);
      setTermStructure(ts);
      setSkew(sk);
      setOIWalls(oi);
      setIVSurface(surf);
      setPrice(prices[0]?.close);
      setHVIV(hvivData);
      setUnusual(unus);
      setVolGtOI(voi);
      setExpirations(exps);
      if (exps.length > 2) setSelectedExp(exps[2]!);
      else if (exps.length > 0) setSelectedExp(exps[0]!);
    }).catch((err) => console.error('Options page load failed:', err))
      .finally(() => setLoading(false));
  }, [underlying]);

  useEffect(() => {
    if (!selectedExp || !underlying) return;
    setChainLoading(true);
    getChainTable(underlying, selectedExp)
      .then(setChain)
      .catch((err) => console.error('Chain load failed:', err))
      .finally(() => setChainLoading(false));
  }, [underlying, selectedExp]);

  if (loading) {
    return <div className="opt-loading"><div className="pulse-bar" style={{ width: '60%' }} /><div className="pulse-bar" style={{ width: '40%' }} /></div>;
  }

  const pcLatest = pcRatio.at(-1);
  const pcSentiment = pcLatest ? (pcLatest.ratio > 1 ? 'BEARISH' : pcLatest.ratio > 0.7 ? 'NEUTRAL' : 'BULLISH') : null;
  const netGEX = gex.length > 0 ? gex.reduce((s, g) => s + g.netGamma, 0) : null;

  return (
    <div className="options-page">
      {/* Toolbar */}
      <div className="opt-toolbar">
        <div className="opt-toolbar-left">
          <span className="opt-symbol">{underlying}</span>
          {price && <span className="opt-toolbar-price">${price.toFixed(2)}</span>}
          <span className="opt-toolbar-label">Options</span>
        </div>
        <div className="opt-toolbar-tabs">
          <button className={`opt-tab ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>
            <BarChart3 size={13} /> Analytics
          </button>
          <button className={`opt-tab ${tab === 'flow' ? 'active' : ''}`} onClick={() => setTab('flow')}>
            <Activity size={13} /> Flow
          </button>
          <button className={`opt-tab ${tab === 'chain' ? 'active' : ''}`} onClick={() => setTab('chain')}>
            <Layers size={13} /> Chain
          </button>
        </div>
      </div>

      {/* ── Analytics Tab ───────────────────────────────────────── */}
      {tab === 'analytics' && (
        <div className="opt-analytics">
          {/* Hero Metrics */}
          <div className="opt-heroes">
            {gauge && (
              <div className="opt-hero-card opt-hero-accent">
                <div className="opt-hero-label">IMPLIED VOL</div>
                <div className="opt-hero-big">{(gauge.currentIV * 100).toFixed(1)}%</div>
                <div className="opt-hero-pctl-bar"><div className="opt-hero-pctl-fill" style={{ width: `${gauge.percentileRank}%` }} /></div>
                <div className="opt-hero-sub">{gauge.percentileRank.toFixed(0)}th percentile · 1Y</div>
              </div>
            )}
            {gauge && (
              <div className="opt-hero-card">
                <div className="opt-hero-label">1Y RANGE</div>
                <div className="opt-hero-range">
                  <span style={{ color: 'var(--green)' }}>{(gauge.min1Y * 100).toFixed(1)}%</span>
                  <span style={{ color: 'var(--text-muted)' }}>—</span>
                  <span style={{ color: 'var(--red)' }}>{(gauge.max1Y * 100).toFixed(1)}%</span>
                </div>
                <div className="opt-hero-sub">Avg {(gauge.avg1Y * 100).toFixed(1)}%</div>
              </div>
            )}
            {pcLatest && (
              <div className="opt-hero-card">
                <div className="opt-hero-label">PUT/CALL</div>
                <div className="opt-hero-big">{pcLatest.ratio.toFixed(2)}</div>
                <span className={`opt-sentiment ${pcSentiment?.toLowerCase()}`}>{pcSentiment}</span>
              </div>
            )}
            <div className="opt-hero-card">
              <div className="opt-hero-label">NET GEX</div>
              <div className="opt-hero-big">{netGEX != null ? formatLargeNumber(netGEX) : '—'}</div>
              <div className="opt-hero-sub">{gex.length} strikes</div>
            </div>
          </div>

          {/* Main: IV History */}
          <div className="card">
            <div className="section-label" style={{ color: 'var(--chart-8)' }}>ATM IMPLIED VOLATILITY · 1 YEAR</div>
            <D3Line data={ivHistory.map((d) => ({ x: d.date, y: d.iv * 100 }))} color="#e879f9" height={260} />
          </div>

          {/* Term Structure + Skew */}
          <div className="opt-grid-2">
            <div className="card">
              <div className="section-label" style={{ color: 'var(--chart-7)' }}>IV TERM STRUCTURE</div>
              <D3Line data={termStructure.map((d) => ({ x: `${d.dte}d`, y: d.iv * 100 }))} color="#38bdf8" height={220} xNumeric />
            </div>
            <div className="card">
              <div className="section-label">VOLATILITY SKEW · 25Δ · 6M</div>
              <D3DualLine data={skew.map((d) => ({ x: d.date, y1: d.putIV25d * 100, y2: d.callIV25d * 100 }))} color1="#f87171" label1="25Δ Put" color2="#34d399" label2="25Δ Call" height={220} />
            </div>
          </div>

          {/* GEX + OI Walls */}
          <div className="opt-grid-2">
            <div className="card"><div className="section-label" style={{ color: 'var(--chart-3)' }}>GAMMA EXPOSURE</div><GEXChart data={gex} currentPrice={price} height={260} /></div>
            <div className="card"><div className="section-label">OPEN INTEREST WALLS</div><OIWallsChart data={oiWalls} currentPrice={price} height={260} /></div>
          </div>

          {/* HV vs IV + P/C Ratio */}
          <div className="opt-grid-2">
            {hviv.length > 0 && (
              <div className="card">
                <div className="section-label" style={{ color: 'var(--chart-2)' }}>HV vs IV · 30D</div>
                <D3DualLine data={hviv.map((d) => ({ x: d.date, y1: d.iv30, y2: d.hv30 }))} color1="#a78bfa" label1="IV" color2="#fb923c" label2="HV" height={220} />
              </div>
            )}
            <div className="card">
              <div className="section-label">PUT/CALL RATIO · 90D</div>
              <D3Bars data={pcRatio.map((d) => ({ x: d.date, y: d.ratio }))} thresholds={{ high: 1.0, low: 0.7 }} height={220} />
            </div>
          </div>

          {/* IV Surface */}
          {ivSurface.length > 0 && (
            <div className="card"><div className="section-label">IV SURFACE · STRIKE × EXPIRATION</div><IVSurfaceHeatmap data={ivSurface} height={320} /></div>
          )}
        </div>
      )}

      {/* ── Flow Tab ────────────────────────────────────────────── */}
      {tab === 'flow' && (
        <div className="flow-panels">
          <div className="card flow-panel">
            <div className="flow-panel-header">
              <Activity size={14} className="flow-icon-orange" />
              <span className="section-label" style={{ marginBottom: 0 }}>UNUSUAL ACTIVITY · VOLUME SPIKES</span>
            </div>
            {unusual.length === 0 ? (
              <div className="empty-state">No unusual activity detected</div>
            ) : (
              <table className="flow-tbl">
                <thead>
                  <tr>
                    <th>Type</th><th>Strike</th><th>Exp</th><th>DTE</th>
                    <th className="r">Volume</th><th className="r">Avg 20d</th><th className="r">Ratio</th><th className="r">IV</th>
                  </tr>
                </thead>
                <tbody>
                  {unusual.map((u, i) => (
                    <tr key={i} className="flow-tbl-row">
                      <td><span className={`type-pill ${u.putCall}`}>{u.putCall.toUpperCase()}</span></td>
                      <td className="strike">${u.strike}</td>
                      <td className="dim">{u.expiration.slice(5)}</td>
                      <td className="dim">{u.dte}d</td>
                      <td className="r vol-hot">{formatLargeNumber(u.volume)}</td>
                      <td className="r dim">{formatLargeNumber(u.avgVolume20d)}</td>
                      <td className="r ratio">{u.volRatio}x</td>
                      <td className="r iv">{(u.impliedVol * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card flow-panel">
            <div className="flow-panel-header">
              <Zap size={14} className="flow-icon-cyan" />
              <span className="section-label" style={{ marginBottom: 0 }}>NEW POSITIONS · VOLUME {'>'} OPEN INTEREST</span>
            </div>
            {volGtOI.length === 0 ? (
              <div className="empty-state">No vol {'>'} OI contracts</div>
            ) : (
              <table className="flow-tbl">
                <thead>
                  <tr>
                    <th>Type</th><th>Strike</th><th>Exp</th>
                    <th className="r">Volume</th><th className="r">OI</th><th className="r">V/OI</th><th className="r">IV</th>
                  </tr>
                </thead>
                <tbody>
                  {volGtOI.map((u, i) => (
                    <tr key={i} className="flow-tbl-row">
                      <td><span className={`type-pill ${u.putCall}`}>{u.putCall.toUpperCase()}</span></td>
                      <td className="strike">${u.strike}</td>
                      <td className="dim">{u.expiration.slice(5)}</td>
                      <td className="r vol-hot">{formatLargeNumber(u.volume)}</td>
                      <td className="r dim">{formatLargeNumber(u.openInterest)}</td>
                      <td className="r ratio">{(u.volume / Math.max(u.openInterest, 1)).toFixed(1)}x</td>
                      <td className="r iv">{(u.impliedVol * 100).toFixed(0)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* ── Chain Tab ───────────────────────────────────────────── */}
      {tab === 'chain' && (
        <div className="card chain-card">
          <div className="chain-top">
            <div className="section-label" style={{ marginBottom: 0 }}>OPTIONS CHAIN</div>
            <div className="exp-selector">
              {expirations.slice(0, 12).map((exp) => (
                <button key={exp} className={`exp-btn ${selectedExp === exp ? 'active' : ''}`} onClick={() => setSelectedExp(exp)}>
                  {exp.slice(5)}
                </button>
              ))}
            </div>
          </div>

          {chainLoading ? (
            <div className="empty-state">Loading chain...</div>
          ) : chain.length === 0 ? (
            <div className="empty-state">Select an expiration</div>
          ) : (
            <ChainGrid chain={chain} price={price} />
          )}
        </div>
      )}
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────────────

function HeatCell({ value, max, color, itm, hot, children }: {
  value: number; max: number; color: string; itm?: boolean; hot?: boolean; children: React.ReactNode;
}) {
  // Opacity scales from 0 to 0.35 based on value/max
  const intensity = max > 0 ? Math.min(value / max, 1) * 0.35 : 0;
  const bg = intensity > 0.01 ? `${color.replace(')', `, ${intensity})`).replace('rgb(', 'rgba(')}` : undefined;
  return (
    <td className={`c-td ${itm ? 'c-itm' : ''} ${hot ? 'c-hot' : ''}`} style={bg ? { background: bg } : undefined}>
      {children}
    </td>
  );
}

function ChainGrid({ chain, price }: { chain: ChainRow[]; price?: number }) {
  const filtered = chain.filter((r) => !price || (r.strike >= price * 0.88 && r.strike <= price * 1.12));
  // Find the ATM divider position
  let atmIdx = -1;
  if (price) {
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i]!.strike >= price) { atmIdx = i; break; }
    }
  }

  // Max values for bar scaling
  const maxCallOI = Math.max(...filtered.map((r) => r.callOI), 1);
  const maxPutOI = Math.max(...filtered.map((r) => r.putOI), 1);
  const maxCallVol = Math.max(...filtered.map((r) => r.callVolume), 1);
  const maxPutVol = Math.max(...filtered.map((r) => r.putVolume), 1);

  return (
    <div className="chain-wrapper">
      <table className="chain-tbl">
        <thead>
          <tr>
            <th className="c-th c-call c-side-label">CALLS θ</th>
            <th className="c-th c-call">Δ</th>
            <th className="c-th c-call">OI</th>
            <th className="c-th c-call c-th-vol">Vol</th>
            <th className="c-th c-call c-th-ask">Ask</th>
            <th className="c-th c-call c-th-bid">Bid</th>
            <th className="c-th c-strike">Strike</th>
            <th className="c-th c-put c-th-bid">Bid</th>
            <th className="c-th c-put c-th-ask">Ask</th>
            <th className="c-th c-put c-th-vol">Vol</th>
            <th className="c-th c-put">OI</th>
            <th className="c-th c-put">Δ</th>
            <th className="c-th c-put c-side-label">θ PUTS</th>
          </tr>
        </thead>
      </table>
      <div className="chain-scroll">
      <table className="chain-tbl">
        <tbody>
          {filtered.map((r, i) => {
            const callITM = price ? r.strike < price : false;
            const putITM = price ? r.strike > price : false;
            const isATM = price ? Math.abs(r.strike - price) < price * 0.005 : false;
            const showDivider = atmIdx === i && price;

            return (
              <>
                {showDivider && (
                  <tr key={`divider-${r.strike}`} className="c-divider">
                    <td colSpan={6} className="c-divider-cell c-divider-left">▲ ITM</td>
                    <td className="c-divider-cell c-divider-price">{price ? `$${price.toFixed(2)}` : ''}</td>
                    <td colSpan={6} className="c-divider-cell c-divider-right">ITM ▼</td>
                  </tr>
                )}
                <tr key={r.strike} className={`c-row ${i % 2 === 1 ? 'c-row-stripe' : ''}`}>
                  <td className={`c-td c-call c-delta ${callITM ? 'c-itm' : ''}`}>{r.callDelta > 0 ? (-Math.abs(r.callDelta * 0.02)).toFixed(2) : ''}</td>
                  <td className={`c-td c-call c-delta ${callITM ? 'c-itm' : ''}`}>{r.callDelta.toFixed(2)}</td>
                  <HeatCell value={r.callOI} max={maxCallOI} color="rgb(52, 211, 153)" itm={callITM}>{formatLargeNumber(r.callOI)}</HeatCell>
                  <HeatCell value={r.callVolume} max={maxCallVol} color="rgb(251, 191, 36)" itm={callITM} hot={r.callVolume > r.callOI && r.callVolume > 100}><span className="c-vol-num">{formatLargeNumber(r.callVolume)}</span></HeatCell>
                  <td className={`c-td c-call c-ask ${callITM ? 'c-itm' : ''}`}>{r.callAsk.toFixed(2)}</td>
                  <td className={`c-td c-call c-bid ${callITM ? 'c-itm' : ''}`}>{r.callBid.toFixed(2)}</td>
                  <td className="c-td c-strike">{r.strike}</td>
                  <td className={`c-td c-put c-bid ${putITM ? 'c-itm' : ''}`}>{r.putBid.toFixed(2)}</td>
                  <td className={`c-td c-put c-ask ${putITM ? 'c-itm' : ''}`}>{r.putAsk.toFixed(2)}</td>
                  <HeatCell value={r.putVolume} max={maxPutVol} color="rgb(251, 191, 36)" itm={putITM} hot={r.putVolume > r.putOI && r.putVolume > 100}><span className="c-vol-num">{formatLargeNumber(r.putVolume)}</span></HeatCell>
                  <HeatCell value={r.putOI} max={maxPutOI} color="rgb(248, 113, 113)" itm={putITM}>{formatLargeNumber(r.putOI)}</HeatCell>
                  <td className={`c-td c-put c-delta ${putITM ? 'c-itm' : ''}`}>{r.putDelta.toFixed(2)}</td>
                  <td className={`c-td c-put c-delta ${putITM ? 'c-itm' : ''}`}>{r.putDelta < 0 ? (Math.abs(r.putDelta * 0.02)).toFixed(2) : ''}</td>
                </tr>
              </>
            );
          })}
        </tbody>
      </table>
      </div>
    </div>
  );
}

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="stat-row">
      <span className="stat-label">{label}</span>
      <span className="stat-value" style={color ? { color } : undefined}>{value}</span>
    </div>
  );
}

// ── D3 Line Chart ──────────────────────────────────────────────────

function D3Line({ data, color, height, xNumeric }: {
  data: { x: string; y: number }[]; color: string; height: number; xNumeric?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length < 2) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);
    const x = d3.scaleLinear().domain([0, data.length - 1]).range([0, iW]);
    const yExtent = d3.extent(data, (d) => d.y) as [number, number];
    const y = d3.scaleLinear().domain(yExtent).range([iH, 0]).nice();
    y.ticks(5).forEach((t) => {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5);
    });
    const line = d3.line<{ x: string; y: number }>().x((_, i) => x(i) as number).y((d) => y(d.y)).curve(d3.curveMonotoneX);
    g.append('path').datum(data).attr('d', line).attr('fill', 'none').attr('stroke', color).attr('stroke-width', 2);
    const area = d3.area<{ x: string; y: number }>().x((_, i) => x(i) as number).y0(iH).y1((d) => y(d.y)).curve(d3.curveMonotoneX);
    g.append('path').datum(data).attr('d', area).attr('fill', color).attr('opacity', 0.08);
    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => `${d}`))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });
    const labelEvery = Math.max(1, Math.floor(data.length / 6));
    const xAxis = g.append('g').attr('transform', `translate(0,${iH})`);
    data.forEach((d, i) => { if (i % labelEvery !== 0) return;
      xAxis.append('text').attr('x', x(i) as number).attr('y', 16).attr('text-anchor', 'middle').attr('fill', '#555b6e').attr('font-size', '8px')
        .attr('font-family', "'JetBrains Mono', monospace").text(xNumeric ? d.x : d.x.slice(5)); });
  }, [data, color, height, xNumeric]);

  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

function D3DualLine({ data, color1, color2, label1, label2, height }: {
  data: { x: string; y1: number; y2: number }[]; color1: string; label1: string; color2: string; label2: string; height: number;
}) {
  const ref = useRef<HTMLDivElement>(null); const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length < 2) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);
    const x = d3.scaleLinear().domain([0, data.length - 1]).range([0, iW]);
    const allY = data.flatMap((d) => [d.y1, d.y2]);
    const y = d3.scaleLinear().domain(d3.extent(allY) as [number, number]).range([iH, 0]).nice();
    y.ticks(5).forEach((t) => { g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5); });
    g.append('path').datum(data).attr('d', d3.line<typeof data[0]>().x((_, i) => x(i) as number).y((d) => y(d.y1)).curve(d3.curveMonotoneX)).attr('fill', 'none').attr('stroke', color1).attr('stroke-width', 2);
    g.append('path').datum(data).attr('d', d3.line<typeof data[0]>().x((_, i) => x(i) as number).y((d) => y(d.y2)).curve(d3.curveMonotoneX)).attr('fill', 'none').attr('stroke', color2).attr('stroke-width', 2);
    const leg = g.append('g').attr('transform', `translate(${iW - 140}, 4)`);
    [{ c: color1, l: label1 }, { c: color2, l: label2 }].forEach((item, i) => {
      leg.append('rect').attr('x', i * 80).attr('y', 0).attr('width', 10).attr('height', 3).attr('rx', 1).attr('fill', item.c);
      leg.append('text').attr('x', i * 80 + 14).attr('y', 4).attr('fill', '#8b90a0').attr('font-size', '9px').attr('font-family', "'DM Sans', sans-serif").text(item.l);
    });
    g.append('g').call(d3.axisLeft(y).ticks(5)).call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });
  }, [data, color1, color2, height]);
  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

function D3Bars({ data, thresholds, height }: {
  data: { x: string; y: number }[]; thresholds: { high: number; low: number }; height: number;
}) {
  const ref = useRef<HTMLDivElement>(null); const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 24, left: 42 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);
    const x = d3.scaleBand<string>().domain(data.map((d) => d.x)).range([0, iW]).padding(0.2);
    const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.y) ?? 2]).range([iH, 0]).nice();
    y.ticks(4).forEach((t) => { g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', '#1c2028').attr('stroke-width', 0.5); });
    if (y.domain()[1]! >= thresholds.high) {
      g.append('line').attr('x1', 0).attr('x2', iW).attr('y1', y(thresholds.high)).attr('y2', y(thresholds.high))
        .attr('stroke', '#ef4444').attr('stroke-width', 1).attr('stroke-dasharray', '4,3').attr('opacity', 0.5);
    }
    g.selectAll('.bar').data(data).join('rect').attr('x', (d) => x(d.x) ?? 0).attr('width', x.bandwidth())
      .attr('y', (d) => y(d.y)).attr('height', (d) => iH - y(d.y)).attr('rx', 1.5)
      .attr('fill', (d) => d.y > thresholds.high ? '#ef4444' : d.y > thresholds.low ? '#fbbf24' : '#34d399').attr('opacity', 0.7);
    g.append('g').call(d3.axisLeft(y).ticks(4).tickFormat((d) => `${d}`)).call((a) => {
      a.select('.domain').remove(); a.selectAll('.tick line').remove();
      a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });
  }, [data, thresholds, height]);
  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

function OIWallsChart({ data, currentPrice, height }: { data: OIWallPoint[]; currentPrice?: number; height: number }) {
  const ref = useRef<HTMLDivElement>(null); const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 12, bottom: 28, left: 48 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;
    const mid = currentPrice ?? data[Math.floor(data.length / 2)]?.strike ?? 0;
    const range = mid * 0.10;
    const filtered = data.filter((d) => d.strike >= mid - range && d.strike <= mid + range);
    if (filtered.length === 0) return;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);
    const x = d3.scaleBand<number>().domain(filtered.map((d) => d.strike)).range([0, iW]).padding(0.1);
    const maxOI = d3.max(filtered, (d) => Math.max(d.callOI, d.putOI)) ?? 1;
    const y = d3.scaleLinear().domain([0, maxOI]).range([iH, 0]).nice();
    const halfBand = x.bandwidth() / 2;
    filtered.forEach((d) => {
      const bx = x(d.strike) ?? 0;
      g.append('rect').attr('x', bx).attr('width', halfBand - 1).attr('y', y(d.callOI)).attr('height', iH - y(d.callOI)).attr('rx', 1).attr('fill', '#34d399').attr('opacity', 0.7);
      g.append('rect').attr('x', bx + halfBand + 1).attr('width', halfBand - 1).attr('y', y(d.putOI)).attr('height', iH - y(d.putOI)).attr('rx', 1).attr('fill', '#ef4444').attr('opacity', 0.7);
    });
    if (currentPrice) {
      const closest = filtered.reduce((p, c) => Math.abs(c.strike - currentPrice) < Math.abs(p.strike - currentPrice) ? c : p);
      const cx = (x(closest.strike) ?? 0) + x.bandwidth() / 2;
      g.append('line').attr('x1', cx).attr('x2', cx).attr('y1', 0).attr('y2', iH).attr('stroke', '#5b8cff').attr('stroke-width', 1.5).attr('stroke-dasharray', '4,3');
    }
    const leg = g.append('g').attr('transform', `translate(${iW - 100}, 4)`);
    [{ c: '#34d399', l: 'Call OI' }, { c: '#ef4444', l: 'Put OI' }].forEach((item, i) => {
      leg.append('rect').attr('x', i * 60).attr('y', 0).attr('width', 10).attr('height', 3).attr('rx', 1).attr('fill', item.c);
      leg.append('text').attr('x', i * 60 + 14).attr('y', 4).attr('fill', '#8b90a0').attr('font-size', '9px').attr('font-family', "'DM Sans', sans-serif").text(item.l);
    });
    const tickEvery = Math.max(1, Math.floor(filtered.length / 10));
    g.append('g').attr('transform', `translate(0,${iH})`).call(d3.axisBottom(x).tickValues(filtered.filter((_, i) => i % tickEvery === 0).map((d) => d.strike)))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace"); });
    g.append('g').call(d3.axisLeft(y).ticks(5).tickFormat((d) => { const v = Number(d); return Math.abs(v) >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v}`; }))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '9px').attr('font-family', "'JetBrains Mono', monospace"); });
  }, [data, currentPrice, height]);
  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}

function IVSurfaceHeatmap({ data, height }: { data: IVSurfacePoint[]; height: number }) {
  const ref = useRef<HTMLDivElement>(null); const svgRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const container = ref.current; const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;
    const width = container.clientWidth;
    const m = { top: 8, right: 60, bottom: 32, left: 60 };
    const iW = width - m.left - m.right; const iH = height - m.top - m.bottom;
    const calls = data.filter((d) => d.putCall === 'call' && d.impliedVol > 0 && d.impliedVol < 2);
    if (calls.length === 0) return;
    const expirations = [...new Set(calls.map((d) => d.expiration))].sort();
    const strikes = [...new Set(calls.map((d) => d.strike))].sort((a, b) => a - b);
    const midStrike = strikes[Math.floor(strikes.length / 2)] ?? 0;
    const strikeRange = midStrike * 0.15;
    const filteredStrikes = strikes.filter((s) => s >= midStrike - strikeRange && s <= midStrike + strikeRange);
    const filteredExps = expirations.slice(0, 12);
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();
    const g = svgSel.append('g').attr('transform', `translate(${m.left},${m.top})`);
    const x = d3.scaleBand<string>().domain(filteredExps).range([0, iW]).padding(0.05);
    const y = d3.scaleBand<number>().domain(filteredStrikes).range([iH, 0]).padding(0.05);
    const ivExtent = d3.extent(calls, (d) => d.impliedVol) as [number, number];
    const colorScale = d3.scaleSequential(d3.interpolateYlOrRd).domain(ivExtent);
    const lookup = new Map<string, number>();
    for (const d of calls) lookup.set(`${d.expiration}:${d.strike}`, d.impliedVol);
    for (const exp of filteredExps) for (const strike of filteredStrikes) {
      const iv = lookup.get(`${exp}:${strike}`); if (iv == null) continue;
      g.append('rect').attr('x', x(exp) ?? 0).attr('y', y(strike) ?? 0).attr('width', x.bandwidth()).attr('height', y.bandwidth()).attr('fill', colorScale(iv)).attr('rx', 1);
    }
    const expTickEvery = Math.max(1, Math.floor(filteredExps.length / 8));
    g.append('g').attr('transform', `translate(0,${iH})`).call(d3.axisBottom(x).tickValues(filteredExps.filter((_, i) => i % expTickEvery === 0)).tickFormat((d) => d.slice(5)))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace").attr('transform', 'rotate(-35)').attr('text-anchor', 'end'); });
    const strikeTickEvery = Math.max(1, Math.floor(filteredStrikes.length / 10));
    g.append('g').call(d3.axisLeft(y).tickValues(filteredStrikes.filter((_, i) => i % strikeTickEvery === 0)))
      .call((a) => { a.select('.domain').remove(); a.selectAll('.tick line').remove();
        a.selectAll('.tick text').attr('fill', '#555b6e').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace"); });
    const legendW = 12; const legendH = iH;
    const legendG = svgSel.append('g').attr('transform', `translate(${width - m.right + 16},${m.top})`);
    const legendScale = d3.scaleLinear().domain(ivExtent).range([legendH, 0]);
    for (let i = 0; i < 50; i++) { const val = ivExtent[0] + (ivExtent[1] - ivExtent[0]) * (i / 50);
      legendG.append('rect').attr('x', 0).attr('y', legendScale(val)).attr('width', legendW).attr('height', legendH / 50 + 1).attr('fill', colorScale(val)); }
    legendG.append('text').attr('x', legendW + 4).attr('y', 8).attr('fill', '#8b90a0').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace").text(`${(ivExtent[1] * 100).toFixed(0)}%`);
    legendG.append('text').attr('x', legendW + 4).attr('y', legendH).attr('fill', '#8b90a0').attr('font-size', '8px').attr('font-family', "'JetBrains Mono', monospace").text(`${(ivExtent[0] * 100).toFixed(0)}%`);
  }, [data, height]);
  return <div ref={ref} style={{ width: '100%' }}><svg ref={svgRef} /></div>;
}
