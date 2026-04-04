import { useState, useEffect } from 'react';
import './DashboardPage.css';
import { useNavigate } from 'react-router-dom';
import {
  getLatestPrices,
  getTreasuryYields,
  getTopMovers,
  getMostActive,
  getSectorPerformance,
  getSparklines,
  getTreemapData,
  getMomentumVelocity,
  getIVGauge,
  getPutCallRatio,
  getGEX,
  getLatestPrices as getLatestPricesSDK,
} from '../lib/sdk';
import type { LatestPrice, TreasuryYield } from '@dataplat/sdk';
import type { Mover, SectorPerformance, MiniBar, TreemapTicker, MomentumBar, IVGauge, PutCallRatioPoint, GEXPoint } from '@dataplat/sdk';
import { formatCurrency, formatPercent, formatVolume } from '@dataplat/sdk';
import { Sparkline } from '../components/charts/Sparkline';
import { TreemapHeatmap } from '../components/charts/TreemapHeatmap';
import { MomentumChart } from '../components/charts/MomentumChart';
import { GEXChart } from '../components/charts/GEXChart';

const INDICES = ['SPY', 'QQQ', 'DIA', 'IWM'];
const WATCHLIST = ['AAPL', 'MSFT', 'NVDA', 'GOOGL', 'AMZN', 'META', 'TSLA', 'JPM', 'V', 'UNH', 'MA', 'HD'];

const SECTOR_COLORS: Record<string, { color: string; dim: string }> = {
  'Tech & Electronics': { color: 'var(--sector-tech)', dim: 'var(--chart-1-dim)' },
  'Financials':         { color: 'var(--sector-finance)', dim: 'var(--chart-2-dim)' },
  'Software & Services':{ color: 'var(--sector-services)', dim: 'var(--chart-8-dim)' },
  'Energy':             { color: 'var(--sector-energy)', dim: 'var(--chart-6-dim)' },
  'Pharma':             { color: 'var(--sector-pharma)', dim: 'var(--chart-3-dim)' },
  'Retail':             { color: 'var(--sector-retail)', dim: 'var(--chart-4-dim)' },
  'Telecom & Utilities':{ color: 'var(--sector-utilities)', dim: 'var(--chart-7-dim)' },
  'Food & Beverage':    { color: 'var(--sector-food)', dim: 'var(--chart-6-dim)' },
  'Other':              { color: 'var(--sector-other)', dim: 'rgba(107, 114, 128, 0.12)' },
};

export function DashboardPage() {
  const navigate = useNavigate();
  const [indexPrices, setIndexPrices] = useState<LatestPrice[]>([]);
  const [indexSparklines, setIndexSparklines] = useState<Record<string, MiniBar[]>>({});
  const [yields, setYields] = useState<TreasuryYield | null>(null);
  const [gainers, setGainers] = useState<Mover[]>([]);
  const [losers, setLosers] = useState<Mover[]>([]);
  const [active, setActive] = useState<Mover[]>([]);
  const [sectors, setSectors] = useState<SectorPerformance[]>([]);
  const [treemapData, setTreemapData] = useState<TreemapTicker[]>([]);
  const [momentum, setMomentum] = useState<MomentumBar[]>([]);
  const [watchPrices, setWatchPrices] = useState<LatestPrice[]>([]);
  const [watchSparklines, setWatchSparklines] = useState<Record<string, MiniBar[]>>({});
  const [ivGauge, setIVGauge] = useState<IVGauge | null>(null);
  const [pcRatio, setPCRatio] = useState<PutCallRatioPoint[]>([]);
  const [gex, setGEX] = useState<GEXPoint[]>([]);
  const [spyPrice, setSpyPrice] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [
          idxPrices, idxSparks, yieldData,
          g, l, act, sec, treemap, mom,
          wPrices, wSparks,
          ivg, pcr, gexData,
        ] = await Promise.all([
          getLatestPrices(INDICES),
          getSparklines(INDICES, 30),
          getTreasuryYields({ start: '2026-03-01' }),
          getTopMovers('gainers', 10),
          getTopMovers('losers', 10),
          getMostActive(10),
          getSectorPerformance(7),
          getTreemapData(),
          getMomentumVelocity('SPY', 26),
          getLatestPrices(WATCHLIST),
          getSparklines(WATCHLIST, 30),
          getIVGauge('SPY'),
          getPutCallRatio('SPY', 60),
          getGEX('SPY'),
        ]);
        setIndexPrices(idxPrices);
        setIndexSparklines(idxSparks);
        setYields(yieldData.at(-1) ?? null);
        setGainers(g);
        setLosers(l);
        setActive(act);
        setSectors(sec);
        setTreemapData(treemap);
        setMomentum(mom);
        setWatchPrices(wPrices);
        setWatchSparklines(wSparks);
        setIVGauge(ivg);
        setPCRatio(pcr);
        setGEX(gexData);
        const spy = idxPrices.find((p) => p.ticker === 'SPY');
        if (spy) setSpyPrice(spy.close);
      } catch (err) {
        console.error('Dashboard load failed:', err);
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="pulse-bar" style={{ width: '70%' }} />
        <div className="pulse-bar" style={{ width: '50%' }} />
        <div className="pulse-bar" style={{ width: '90%' }} />
        <div className="pulse-bar" style={{ width: '60%' }} />
      </div>
    );
  }

  return (
    <div className="dashboard">
      {/* ── Row 1: Indices + Yields ──────────────────────────────── */}
      <div className="dashboard-top">
        <div className="dashboard-indices">
          {indexPrices.map((idx) => (
            <button key={idx.ticker} className="index-card" onClick={() => navigate(`/ticker/${idx.ticker}`)}>
              <div className="index-header">
                <span className="index-ticker">{idx.ticker}</span>
                <span className={`index-badge ${idx.changePct >= 0 ? 'up' : 'down'}`}>
                  {idx.changePct >= 0 ? '▲' : '▼'} {formatPercent(idx.changePct)}
                </span>
              </div>
              <div className="index-price">{formatCurrency(idx.close)}</div>
              <Sparkline data={indexSparklines[idx.ticker] ?? []} width={130} height={32} />
            </button>
          ))}
        </div>
        {yields && (
          <div className="yields-card">
            <div className="section-label">YIELDS</div>
            <div className="yields-grid">
              <YieldCell label="2Y" value={yields.yield2Year} />
              <YieldCell label="10Y" value={yields.yield10Year} />
              <YieldCell label="30Y" value={yields.yield30Year} />
              <YieldCell
                label="2s10s"
                value={yields.yield10Year != null && yields.yield2Year != null ? yields.yield10Year - yields.yield2Year : null}
                highlight
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Row 2: Sector Performance + Momentum ─────────────────── */}
      <div className="row-2">
        <div className="card sector-card">
          <div className="section-label">SECTOR PERFORMANCE · 1W</div>
          <div className="sector-tiles">
            {sectors.map((s) => {
              const sc = SECTOR_COLORS[s.sector] ?? SECTOR_COLORS['Other']!;
              return (
                <div key={s.sector} className="sector-tile" style={{ background: sc.dim, borderLeftColor: sc.color }}>
                  <div className="sector-name">{s.sector}</div>
                  <div className={`sector-return ${s.avgReturnPct >= 0 ? 'up' : 'down'}`}>
                    {s.avgReturnPct >= 0 ? '+' : ''}{s.avgReturnPct.toFixed(2)}%
                  </div>
                  <div className="sector-count">{s.tickerCount}</div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="card momentum-card">
          <div className="section-label">MOMENTUM VELOCITY · SPY · WEEKLY</div>
          <MomentumChart data={momentum} height={180} />
        </div>
      </div>

      {/* ── Row 3: Derivatives (SPY Options) ─────────────────────── */}
      <div className="deriv-row">
        {/* IV Gauge */}
        {ivGauge && (
          <div className="card deriv-gauge">
            <div className="section-label">SPY IMPLIED VOLATILITY</div>
            <div className="iv-hero">{(ivGauge.currentIV * 100).toFixed(1)}%</div>
            <div className="iv-percentile">
              <div className="iv-pctl-bar">
                <div className="iv-pctl-fill" style={{ width: `${ivGauge.percentileRank}%` }} />
                <div className="iv-pctl-marker" style={{ left: `${ivGauge.percentileRank}%` }} />
              </div>
              <div className="iv-pctl-label">{ivGauge.percentileRank.toFixed(0)}th percentile · 1Y</div>
            </div>
            <div className="iv-range">
              <span className="iv-range-label">1Y Range</span>
              <span className="iv-range-values">{(ivGauge.min1Y * 100).toFixed(1)}% — {(ivGauge.max1Y * 100).toFixed(1)}%</span>
            </div>
          </div>
        )}

        {/* Put/Call Ratio */}
        {pcRatio.length > 0 && (
          <div className="card deriv-pcr">
            <div className="section-label">PUT/CALL RATIO · SPY · 60D</div>
            <div className="pcr-current">
              <span className="pcr-value">{pcRatio.at(-1)?.ratio.toFixed(2) ?? '—'}</span>
              <span className={`pcr-sentiment ${(pcRatio.at(-1)?.ratio ?? 0) > 1 ? 'bearish' : 'bullish'}`}>
                {(pcRatio.at(-1)?.ratio ?? 0) > 1 ? 'BEARISH' : (pcRatio.at(-1)?.ratio ?? 0) > 0.7 ? 'NEUTRAL' : 'BULLISH'}
              </span>
            </div>
            <div className="pcr-chart">
              {pcRatio.slice(-30).map((p, i) => {
                const maxR = Math.max(...pcRatio.slice(-30).map((r) => r.ratio), 1.5);
                const h = (p.ratio / maxR) * 100;
                return (
                  <div key={i} className="pcr-bar-wrap">
                    <div
                      className={`pcr-bar ${p.ratio > 1 ? 'high' : p.ratio > 0.7 ? 'mid' : 'low'}`}
                      style={{ height: `${h}%` }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* GEX */}
        {gex.length > 0 && (
          <div className="card deriv-gex">
            <div className="section-label">GAMMA EXPOSURE · SPY</div>
            <GEXChart data={gex} currentPrice={spyPrice} height={180} />
          </div>
        )}
      </div>

      {/* ── Row 4: Market Treemap ────────────────────────────────── */}
      <div className="card treemap-card">
        <div className="section-label">MARKET MAP · S&P 500 · DAILY CHANGE</div>
        <TreemapHeatmap
          data={treemapData}
          height={380}
          onTickerClick={(t) => navigate(`/ticker/${t}`)}
        />
      </div>

      {/* ── Row 4: Movers ────────────────────────────────────────── */}
      <div className="movers-row">
        <MoversCard title="TOP GAINERS" accent="up" movers={gainers} onTickerClick={(t) => navigate(`/ticker/${t}`)} />
        <MoversCard title="TOP LOSERS" accent="down" movers={losers} onTickerClick={(t) => navigate(`/ticker/${t}`)} />
        <MoversCard title="MOST ACTIVE" accent="blue" movers={active} showVolume onTickerClick={(t) => navigate(`/ticker/${t}`)} />
      </div>

      {/* ── Row 5: Watchlist ──────────────────────────────────────── */}
      <div className="card">
        <div className="section-label">WATCHLIST</div>
        <div className="watchlist-grid">
          {watchPrices.map((p) => (
            <button key={p.ticker} className="watch-card" onClick={() => navigate(`/ticker/${p.ticker}`)}>
              <div className="watch-top">
                <span className="watch-ticker">{p.ticker}</span>
                <Sparkline data={watchSparklines[p.ticker] ?? []} width={64} height={24} />
              </div>
              <div className="watch-price">{formatCurrency(p.close)}</div>
              <span className={`watch-badge ${p.changePct >= 0 ? 'up' : 'down'}`}>
                {p.changePct >= 0 ? '▲' : '▼'} {formatPercent(p.changePct)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Sub-components ─────────────────────────────────────────────────

function YieldCell({ label, value, highlight }: { label: string; value: number | null; highlight?: boolean }) {
  return (
    <div className={`yield-cell ${highlight ? 'highlight' : ''}`}>
      <div className="yield-label">{label}</div>
      <div className="yield-value">{value != null ? `${value.toFixed(2)}%` : '—'}</div>
    </div>
  );
}

function MoversCard({
  title, accent, movers, showVolume, onTickerClick,
}: {
  title: string;
  accent: 'up' | 'down' | 'blue';
  movers: Mover[];
  showVolume?: boolean;
  onTickerClick: (t: string) => void;
}) {
  return (
    <div className={`card movers-card movers-${accent}`}>
      <div className={`section-label accent-${accent}`}>{title}</div>
      <div className="movers-list">
        {movers.map((m, i) => (
          <button key={`${m.ticker}-${i}`} className="mover-row" onClick={() => onTickerClick(m.ticker)}>
            <span className="mover-rank">{i + 1}</span>
            <span className="mover-ticker">{m.ticker}</span>
            <span className="mover-name">{m.name?.slice(0, 20) ?? ''}</span>
            <span className="mover-price">{formatCurrency(m.close)}</span>
            {showVolume ? (
              <span className="mover-vol">{formatVolume(m.volume)}</span>
            ) : (
              <span className={`mover-change ${m.changePct >= 0 ? 'up' : 'down'}`}>
                {m.changePct >= 0 ? '+' : ''}{m.changePct.toFixed(2)}%
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
