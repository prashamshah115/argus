import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { createChart, type IChartApi, ColorType } from 'lightweight-charts';
import './TickerPage.css';
import { getOHLCV, getTicker, getFinancials, getDividends, getSplits } from '../lib/sdk';
import type { OHLCVBar, OHLCVInterval, UniverseEntry, Financial, Dividend, StockSplit } from '@dataplat/sdk';
import {
  formatCurrency, formatPercent, formatLargeNumber, formatDate,
  computeSMA, computeEMA, computeBollingerBands,
} from '@dataplat/sdk';
import { TrendingUp } from 'lucide-react';

type PageTab = 'chart' | 'company';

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
  const [pageTab, setPageTab] = useState<PageTab>('company');
  const [interval, setInterval_] = useState<OHLCVInterval>('1d');
  const [bars, setBars] = useState<OHLCVBar[]>([]);
  const [info, setInfo] = useState<UniverseEntry | null>(null);
  const [loading, setLoading] = useState(true);

  // Overlays
  const [showSMA20, setShowSMA20] = useState(false);
  const [showSMA50, setShowSMA50] = useState(false);
  const [showSMA200, setShowSMA200] = useState(false);
  const [showEMA12, setShowEMA12] = useState(false);
  const [showBB, setShowBB] = useState(false);

  // Company data
  const [financials, setFinancials] = useState<Financial[]>([]);
  const [dividends, setDividends] = useState<Dividend[]>([]);
  const [splits, setSplits] = useState<StockSplit[]>([]);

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

  // Fetch company data
  useEffect(() => {
    if (!ticker) return;
    Promise.all([
      getFinancials({ ticker, limit: 40 }),
      getDividends(ticker),
      getSplits(ticker),
    ]).then(([fin, div, spl]) => {
      setFinancials(fin);
      setDividends(div);
      setSplits(spl);
    }).catch((err) => console.error('Company data load failed:', err));
  }, [ticker]);

  // Chart
  useEffect(() => {
    if (pageTab !== 'chart') return;
    const container = chartContainerRef.current;
    if (!container || bars.length === 0) return;
    if (chartRef.current) { chartRef.current.remove(); chartRef.current = null; }

    const chart = createChart(container, {
      width: container.clientWidth, height: container.clientHeight,
      layout: { background: { type: ColorType.Solid, color: '#111318' }, textColor: '#8b90a0', fontFamily: "'JetBrains Mono', monospace", fontSize: 11 },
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
    const ro = new ResizeObserver((entries) => { for (const e of entries) chart.applyOptions({ width: e.contentRect.width, height: e.contentRect.height }); });
    ro.observe(container);
    return () => { ro.disconnect(); chart.remove(); chartRef.current = null; };
  }, [bars, interval, showSMA20, showSMA50, showSMA200, showEMA12, showBB, pageTab]);

  const lastBar = bars.at(-1);
  const prevBar = bars.at(-2);
  const changePct = lastBar && prevBar && prevBar.close > 0 ? ((lastBar.close - prevBar.close) / prevBar.close) * 100 : 0;
  const latestAnnual = financials.find((f) => f.timeframe === 'annual');

  return (
    <div className={`ticker-page ${pageTab === 'chart' ? 'ticker-page-chart' : ''}`}>
      {/* ── Toolbar: TradingView-style single bar ── */}
      <div className="tv-toolbar">
        {/* Left: ticker info + price */}
        <div className="tv-ticker-info">
          <span className="tv-symbol">{ticker}</span>
          <span className="tv-price">{lastBar ? formatCurrency(lastBar.close) : '—'}</span>
          {lastBar && (
            <span className={`tv-change ${changePct >= 0 ? 'up' : 'down'}`}>
              {changePct >= 0 ? '▲' : '▼'} {formatPercent(changePct)}
            </span>
          )}
          <span className="tv-name">{info?.name?.slice(0, 30) ?? ''}</span>
        </div>

        {/* Center: intervals + overlays (only on chart tab) */}
        {pageTab === 'chart' && (
          <div className="tv-controls">
            <div className="interval-group">
              {INTERVALS.map((item) => (
                <button key={item.value} className={`interval-btn ${interval === item.value ? 'active' : ''}`} onClick={() => setInterval_(item.value)}>{item.label}</button>
              ))}
            </div>
            <div className="tv-sep" />
            <div className="overlay-group">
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
        )}

        {/* Right: page tabs */}
        <div className="tv-tabs">
          <button className={`tv-tab ${pageTab === 'chart' ? 'active' : ''}`} onClick={() => setPageTab('chart')}>Chart</button>
          <button className={`tv-tab ${pageTab === 'company' ? 'active' : ''}`} onClick={() => setPageTab('company')}>Company</button>
        </div>
      </div>

      {/* ═══ CHART TAB — fills all remaining space ═══ */}
      {pageTab === 'chart' && (
        <div className="tv-chart-area">
          {loading ? <div className="chart-placeholder">Loading...</div> : bars.length === 0 ? <div className="chart-placeholder">No data for {ticker}</div> : <div ref={chartContainerRef} className="tv-chart-container" />}
        </div>
      )}

      {/* ═══ COMPANY TAB ═══ */}
      {pageTab === 'company' && (
        <div className="company-scroll">
          <CompanyView info={info} financials={financials} dividends={dividends} splits={splits} lastPrice={lastBar?.close} />
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// COMPANY VIEW — all fundamentals in one dense view
// ═══════════════════════════════════════════════════════════════════

function CompanyView({ info, financials, dividends, splits, lastPrice }: {
  info: UniverseEntry | null;
  financials: Financial[];
  dividends: Dividend[];
  splits: StockSplit[];
  lastPrice?: number;
}) {
  const latestAnnual = financials.find((f) => f.timeframe === 'annual');
  const fin = latestAnnual;

  // Computed stats
  const grossMargin = fin?.revenue && fin.grossProfit != null ? (fin.grossProfit / fin.revenue * 100) : null;
  const netMargin = fin?.revenue && fin.netIncome != null ? (fin.netIncome / fin.revenue * 100) : null;
  const pe = lastPrice && fin?.dilutedEps && fin.dilutedEps > 0 ? lastPrice / fin.dilutedEps : null;
  const fcf = fin?.operatingCashFlow != null && fin?.capex != null ? fin.operatingCashFlow - Math.abs(fin.capex) : null;
  const debtToEquity = fin?.totalLiabilities != null && fin?.totalEquity != null && fin.totalEquity > 0 ? fin.totalLiabilities / fin.totalEquity : null;
  const currentRatio = fin?.currentAssets != null && fin?.currentLiabilities != null && fin.currentLiabilities > 0 ? fin.currentAssets / fin.currentLiabilities : null;
  const roe = fin?.netIncome != null && fin?.totalEquity != null && fin.totalEquity > 0 ? (fin.netIncome / fin.totalEquity) * 100 : null;

  const annualDiv = dividends.filter((d) => new Date(d.exDividendDate) > new Date(Date.now() - 365 * 86400000));
  const divYield = lastPrice && annualDiv.length > 0 ? (annualDiv.reduce((s, d) => s + d.cashAmount, 0) / lastPrice) * 100 : null;

  // Quarterly financials for the statements table
  const quarters = financials.filter((f) => f.timeframe === 'quarterly').slice(0, 8).reverse();

  // Revenue trend for mini chart
  const revTrend = quarters.map((q) => q.revenue).filter((v): v is number => v != null);
  const niTrend = quarters.map((q) => q.netIncome).filter((v): v is number => v != null);
  const epsTrend = quarters.map((q) => q.dilutedEps).filter((v): v is number => v != null);

  return (
    <div className="company-view">
      {/* Hero Metrics — the 4 most important numbers */}
      <div className="hero-metrics">
        <HeroCard label="Market Cap" value={info?.marketCap != null ? formatLargeNumber(info.marketCap) : '—'} />
        <HeroCard label="P/E" value={pe != null ? pe.toFixed(1) : '—'} />
        <HeroCard label="Revenue" value={fin?.revenue != null ? formatLargeNumber(fin.revenue) : '—'} trend={revTrend} />
        <HeroCard label="Net Income" value={fin?.netIncome != null ? formatLargeNumber(fin.netIncome) : '—'} up={fin?.netIncome != null ? fin.netIncome > 0 : undefined} trend={niTrend} />
        <HeroCard label="EPS" value={fin?.dilutedEps != null ? `$${fin.dilutedEps.toFixed(2)}` : '—'} trend={epsTrend} />
        <HeroCard label="Div Yield" value={divYield != null ? `${divYield.toFixed(2)}%` : '—'} />
      </div>

      {/* Grouped Stats */}
      <div className="stats-groups">
        <div className="tab-card stats-group">
          <div className="section-label" style={{ color: 'var(--chart-1)' }}>PROFITABILITY</div>
          <OvItem label="Gross Margin" value={grossMargin != null ? `${grossMargin.toFixed(1)}%` : '—'} up={grossMargin != null ? grossMargin > 40 : undefined} />
          <OvItem label="Net Margin" value={netMargin != null ? `${netMargin.toFixed(1)}%` : '—'} up={netMargin != null ? netMargin > 0 : undefined} />
          <OvItem label="ROE" value={roe != null ? `${roe.toFixed(1)}%` : '—'} up={roe != null ? roe > 0 : undefined} />
          <OvItem label="Free Cash Flow" value={fcf != null ? formatLargeNumber(fcf) : '—'} up={fcf != null ? fcf > 0 : undefined} />
        </div>
        <div className="tab-card stats-group">
          <div className="section-label" style={{ color: 'var(--chart-2)' }}>FINANCIAL HEALTH</div>
          <OvItem label="Debt/Equity" value={debtToEquity != null ? `${debtToEquity.toFixed(2)}x` : '—'} up={debtToEquity != null ? debtToEquity < 1 : undefined} />
          <OvItem label="Current Ratio" value={currentRatio != null ? `${currentRatio.toFixed(2)}x` : '—'} up={currentRatio != null ? currentRatio > 1 : undefined} />
          <OvItem label="Total Assets" value={fin?.totalAssets != null ? formatLargeNumber(fin.totalAssets) : '—'} plain />
          <OvItem label="Total Debt" value={fin?.longTermDebt != null ? formatLargeNumber(fin.longTermDebt) : '—'} plain />
        </div>
        <div className="tab-card stats-group">
          <div className="section-label" style={{ color: 'var(--chart-8)' }}>COMPANY INFO</div>
          <OvItem label="Sector" value={info?.sicDescription?.slice(0, 28) ?? '—'} plain />
          <OvItem label="Exchange" value={info?.exchange ?? '—'} plain />
          <OvItem label="Employees" value={info?.totalEmployees != null ? formatLargeNumber(info.totalEmployees) : '—'} plain />
          <OvItem label="Listed" value={info?.listDate ?? '—'} plain />
        </div>
      </div>

      {/* Financial Statements — quarters as columns */}
      {quarters.length > 0 && (
        <div className="tab-card">
          <div className="section-label">INCOME STATEMENT · QUARTERLY</div>
          <FinancialStatementsTable quarters={quarters} rows={[
            { label: 'Revenue', key: 'revenue' },
            { label: 'Cost of Revenue', key: 'costOfRevenue' },
            { label: 'Gross Profit', key: 'grossProfit' },
            { label: 'Operating Expenses', key: 'operatingExpenses' },
            { label: 'Operating Income', key: 'operatingIncome' },
            { label: 'Net Income', key: 'netIncome' },
            { label: 'EPS (Diluted)', key: 'dilutedEps', isCurrency: false, decimals: 2, prefix: '$' },
          ]} />
        </div>
      )}

      {quarters.length > 0 && quarters.some((q) => q.totalAssets != null) && (
        <div className="tab-card">
          <div className="section-label">BALANCE SHEET · QUARTERLY</div>
          <FinancialStatementsTable quarters={quarters} rows={[
            { label: 'Total Assets', key: 'totalAssets' },
            { label: 'Current Assets', key: 'currentAssets' },
            { label: 'Total Liabilities', key: 'totalLiabilities' },
            { label: 'Current Liabilities', key: 'currentLiabilities' },
            { label: 'Total Equity', key: 'totalEquity' },
            { label: 'Long-Term Debt', key: 'longTermDebt' },
            { label: 'Cash & Equivalents', key: 'cashAndEquivalents' },
          ]} />
        </div>
      )}

      {quarters.length > 0 && quarters.some((q) => q.operatingCashFlow != null) && (
        <div className="tab-card">
          <div className="section-label">CASH FLOW · QUARTERLY</div>
          <FinancialStatementsTable quarters={quarters} rows={[
            { label: 'Operating CF', key: 'operatingCashFlow' },
            { label: 'Investing CF', key: 'investingCashFlow' },
            { label: 'Financing CF', key: 'financingCashFlow' },
            { label: 'CapEx', key: 'capex' },
            { label: 'Depreciation', key: 'depreciationAmortization' },
          ]} />
        </div>
      )}

      {/* Dividends & Splits */}
      {(dividends.length > 0 || splits.length > 0) && (
        <div className="tab-card">
          {dividends.length > 0 && (
            <>
              <div className="section-label">DIVIDEND HISTORY</div>
              <table className="div-table">
                <thead><tr><th>Ex-Date</th><th>Pay Date</th><th className="r">Amount</th><th>Type</th><th>Freq</th></tr></thead>
                <tbody>
                  {dividends.slice(0, 12).map((d, i) => (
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
            </>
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
      )}

      {/* Description */}
      {info?.description && (
        <div className="tab-card">
          <div className="section-label">ABOUT</div>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7 }}>
            {info.description}
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// FINANCIAL STATEMENTS TABLE — quarters as columns, line items as rows
// ═══════════════════════════════════════════════════════════════════

interface FinRow {
  label: string;
  key: string;
  isCurrency?: boolean;
  decimals?: number;
  prefix?: string;
}

function FinancialStatementsTable({ quarters: allQuarters, rows }: { quarters: Financial[]; rows: FinRow[] }) {
  // Limit to 6 quarters, most recent first (left to right = newest to oldest)
  const quarters = allQuarters.slice(-6).reverse();

  return (
    <div className="fin-stmt-scroll">
      <table className="fin-stmt-tbl">
        <thead>
          <tr>
            <th className="fin-th fin-th-label"></th>
            {quarters.map((q, i) => (
              <th key={`${q.fiscalYear}-${q.fiscalPeriod}`} className={`fin-th fin-th-period ${i === 0 ? 'fin-th-latest' : ''}`}>
                {q.fiscalPeriod} {q.fiscalYear}
              </th>
            ))}
            <th className="fin-th fin-th-trend">Trend</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIdx) => {
            const values = quarters.map((q) => (q as unknown as Record<string, unknown>)[row.key] as number | null);
            const nonNull = values.filter((v): v is number => v != null);

            return (
              <tr key={row.key} className={`fin-row ${rowIdx % 2 === 1 ? 'fin-row-stripe' : ''}`}>
                <td className="fin-td fin-td-label">{row.label}</td>
                {values.map((val, i) => {
                  const prev = i < values.length - 1 ? values[i + 1] : null;
                  const isNeg = val != null && val < 0;
                  const improved = val != null && prev != null ? val > prev : undefined;
                  const formatted = val != null
                    ? (row.prefix ?? '') + (row.isCurrency === false
                      ? val.toFixed(row.decimals ?? 0)
                      : formatLargeNumber(val))
                    : '—';

                  // Color: green if improved QoQ, red if declined, neutral if first or null
                  let colorClass = '';
                  if (val != null && improved === true) colorClass = 'fin-improved';
                  else if (val != null && improved === false) colorClass = 'fin-declined';
                  else if (isNeg) colorClass = 'fin-neg';

                  return (
                    <td key={i} className={`fin-td fin-td-value ${i === 0 ? 'fin-td-latest' : ''}`}>
                      <span className={`fin-num ${colorClass}`}>{formatted}</span>
                    </td>
                  );
                })}
                <td className="fin-td fin-td-trend">
                  {nonNull.length >= 2 && <RowSparkline values={[...nonNull].reverse()} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RowSparkline({ values }: { values: number[] }) {
  const w = 50; const h = 18; const pad = 2;
  const min = Math.min(...values); const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    return `${x},${y}`;
  });
  const last = values.at(-1)!; const first = values[0]!;
  const color = last >= first ? 'var(--green)' : 'var(--red)';
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════

function HeroCard({ label, value, up, trend }: { label: string; value: string; up?: boolean; trend?: number[] }) {
  const cls = up === true ? ' up' : up === false ? ' down' : '';
  return (
    <div className="hero-card">
      <div className="hero-label">{label}</div>
      <div className="hero-row">
        <span className={`hero-value${cls}`}>{value}</span>
        {trend && trend.length >= 2 && <MiniTrendSVG values={trend} />}
      </div>
    </div>
  );
}

function MiniTrendSVG({ values }: { values: number[] }) {
  const w = 60; const h = 24; const pad = 2;
  const min = Math.min(...values); const max = Math.max(...values);
  const range = max - min || 1;
  const points = values.map((v, i) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / range) * (h - pad * 2);
    return `${x},${y}`;
  });
  const last = values.at(-1)!; const first = values[0]!;
  const color = last >= first ? 'var(--green)' : 'var(--red)';
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="hero-trend">
      <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function OvItem({ label, value, up, plain }: { label: string; value: string; up?: boolean; plain?: boolean }) {
  const cls = plain ? '' : up === true ? ' up' : up === false ? ' down' : '';
  return <div className="ov-item"><div className="ov-label">{label}</div><div className={`ov-value${cls}`}>{value}</div></div>;
}
