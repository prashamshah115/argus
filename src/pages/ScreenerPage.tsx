import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import './ScreenerPage.css';
import { getScreenerData } from '../lib/sdk';
import type { ScreenerRow } from '@dataplat/sdk';
import { formatCurrency, formatPercent, formatLargeNumber } from '@dataplat/sdk';
import { Filter, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';

/** Map change % to 7-stop heatmap background color */
function heatColor(pct: number): string {
  if (pct <= -5) return 'var(--heat-neg-strong)';
  if (pct <= -3) return 'var(--heat-neg)';
  if (pct <= -1) return 'var(--heat-neg-light)';
  if (pct < 1) return 'var(--heat-neutral)';
  if (pct < 3) return 'var(--heat-pos-light)';
  if (pct < 5) return 'var(--heat-pos)';
  return 'var(--heat-pos-strong)';
}

type SortKey = keyof ScreenerRow;
type SortDir = 'asc' | 'desc';

const SECTORS = ['All', 'Tech & Electronics', 'Software & Services', 'Financials', 'Pharma', 'Retail', 'Telecom & Utilities', 'Energy', 'Food & Beverage', 'Other'];

export function ScreenerPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<ScreenerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sector, setSector] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('marketCap');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    getScreenerData()
      .then(setData)
      .catch((err) => console.error('Screener load failed:', err))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    let rows = data;
    if (sector !== 'All') rows = rows.filter((r) => r.sector === sector);
    if (search) {
      const q = search.toUpperCase();
      rows = rows.filter((r) => r.ticker.includes(q) || r.name.toUpperCase().includes(q));
    }
    rows = [...rows].sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      if (typeof av === 'string' && typeof bv === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
    return rows;
  }, [data, sector, sortKey, sortDir, search]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown size={10} className="sort-idle" />;
    return sortDir === 'asc' ? <ArrowUp size={10} /> : <ArrowDown size={10} />;
  }

  if (loading) {
    return <div className="screener-loading"><div className="pulse-bar" style={{ width: '70%' }} /><div className="pulse-bar" style={{ width: '50%' }} /></div>;
  }

  return (
    <div className="screener-page">
      <div className="screener-header">
        <h1 className="screener-title">Screener</h1>
        <span className="screener-count">{filtered.length} tickers</span>
      </div>

      {/* Filters */}
      <div className="screener-filters">
        <Filter size={14} className="filter-icon" />
        <div className="sector-pills">
          {SECTORS.map((s) => (
            <button key={s} className={`sector-pill ${sector === s ? 'active' : ''}`} onClick={() => setSector(s)}>
              {s}
            </button>
          ))}
        </div>
        <input
          className="screener-search"
          placeholder="Filter..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Table */}
      <div className="screener-table-wrap">
        <table className="screener-tbl">
          <thead>
            <tr>
              <th className="s-th" onClick={() => toggleSort('ticker')}>Ticker <SortIcon col="ticker" /></th>
              <th className="s-th s-name">Name</th>
              <th className="s-th" onClick={() => toggleSort('sector')}>Sector <SortIcon col="sector" /></th>
              <th className="s-th r" onClick={() => toggleSort('close')}>Price <SortIcon col="close" /></th>
              <th className="s-th r" onClick={() => toggleSort('changePct')}>Chg% <SortIcon col="changePct" /></th>
              <th className="s-th r" onClick={() => toggleSort('marketCap')}>Mkt Cap <SortIcon col="marketCap" /></th>
              <th className="s-th r" onClick={() => toggleSort('pe')}>P/E <SortIcon col="pe" /></th>
              <th className="s-th r" onClick={() => toggleSort('revenue')}>Revenue <SortIcon col="revenue" /></th>
              <th className="s-th r" onClick={() => toggleSort('grossMargin')}>Gross % <SortIcon col="grossMargin" /></th>
              <th className="s-th r" onClick={() => toggleSort('netMargin')}>Net % <SortIcon col="netMargin" /></th>
              <th className="s-th r" onClick={() => toggleSort('volume')}>Volume <SortIcon col="volume" /></th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.ticker} className="s-row" onClick={() => navigate(`/ticker/${r.ticker}`)}>
                <td className="s-td s-ticker">{r.ticker}</td>
                <td className="s-td s-name-cell">{r.name.slice(0, 30)}</td>
                <td className="s-td s-sector">{r.sector}</td>
                <td className="s-td r mono">{formatCurrency(r.close)}</td>
                <td className="s-td r mono" style={{ background: heatColor(r.changePct), color: 'var(--text-primary)' }}>{formatPercent(r.changePct)}</td>
                <td className="s-td r mono">{formatLargeNumber(r.marketCap)}</td>
                <td className="s-td r mono dim">{r.pe != null ? r.pe.toFixed(1) : '—'}</td>
                <td className="s-td r mono">{r.revenue != null ? formatLargeNumber(r.revenue) : '—'}</td>
                <td className={`s-td r mono ${(r.grossMargin ?? 0) >= 50 ? 'up' : ''}`}>{r.grossMargin != null ? `${r.grossMargin}%` : '—'}</td>
                <td className={`s-td r mono ${(r.netMargin ?? 0) >= 0 ? 'up' : 'down'}`}>{r.netMargin != null ? `${r.netMargin}%` : '—'}</td>
                <td className="s-td r mono dim">{formatLargeNumber(r.volume)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
