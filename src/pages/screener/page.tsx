import { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Filter, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { formatCurrency, formatPercent, formatLargeNumber } from '@dataplat/sdk';
import type { ScreenerRow } from '@dataplat/sdk';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';

import { useScreener } from '@/hooks/use-screener';
import { useKeyboardNavigation } from '@/hooks/use-keyboard-navigation';
import { cn } from '@/lib/utils';

type SortKey = keyof ScreenerRow;
type SortDir = 'asc' | 'desc';

const SECTORS = ['All', 'Tech & Electronics', 'Software & Services', 'Financials', 'Pharma', 'Retail', 'Telecom & Utilities', 'Energy', 'Food & Beverage', 'Other'];

export function ScreenerPage() {
  const navigate = useNavigate();
  const { data: rawData, isLoading, isError, refetch } = useScreener();
  const tableRef = useRef<HTMLDivElement>(null);
  const [sector, setSector] = useState('All');
  const [sortKey, setSortKey] = useState<SortKey>('marketCap');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    let rows = rawData ?? [];
    if (sector !== 'All') rows = rows.filter((r) => r.sector === sector);
    if (search) {
      const q = search.toUpperCase();
      rows = rows.filter((r) => r.ticker.includes(q) || r.name.toUpperCase().includes(q));
    }
    return [...rows].sort((a, b) => {
      const av = a[sortKey] ?? 0;
      const bv = b[sortKey] ?? 0;
      if (typeof av === 'string' && typeof bv === 'string')
        return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av);
      return sortDir === 'asc' ? (av as number) - (bv as number) : (bv as number) - (av as number);
    });
  }, [rawData, sector, sortKey, sortDir, search]);

  const { selectedIndex, onKeyDown } = useKeyboardNavigation({
    items: filtered,
    onSelect: (r) => navigate(`/ticker/${r.ticker}`),
    containerRef: tableRef,
  });

  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => tableRef.current,
    estimateSize: () => 40,
    overscan: 10,
  });

  // Scroll to top when sort or filter changes
  useEffect(() => {
    rowVirtualizer.scrollToIndex(0);
  }, [sortKey, sortDir, sector, search]);

  function toggleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('desc'); }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (sortKey !== col) return <ArrowUpDown size={10} className="opacity-30" />;
    return sortDir === 'asc' ? <ArrowUp size={10} /> : <ArrowDown size={10} />;
  }

  if (isError) {
    return (
      <PageShell header={<PageHeader title="Screener" />}>
        <ErrorState
          title="Screener unavailable"
          description="Could not load ticker data. Check your connection and try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  if (isLoading) {
    return (
      <PageShell header={<PageHeader title="Screener" />}>
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-[500px] w-full" />
      </PageShell>
    );
  }

  return (
    <PageShell
      header={
        <PageHeader title="Screener" subtitle={`${filtered.length} tickers`} />
      }
    >
      {/* Filters */}
      <div className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-surface-secondary px-4 py-2.5 overflow-x-auto">
        <Filter size={14} strokeWidth={1.8} className="text-text-muted shrink-0" />
        <div className="flex gap-1 shrink-0">
          {SECTORS.map((s) => (
            <button
              key={s}
              onClick={() => setSector(s)}
              className={cn(
                'px-3.5 py-1.5 rounded-pill border-none text-[12px] font-medium cursor-pointer whitespace-nowrap transition-all duration-[120ms]',
                sector === s
                  ? 'bg-accent-glow text-accent font-semibold'
                  : 'bg-transparent text-text-muted hover:text-text-secondary hover:bg-surface-tertiary',
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <input
          placeholder="Filter..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="ml-auto bg-surface-tertiary border border-border-default rounded-lg px-3 py-1.5 text-text-primary font-mono text-[12px] outline-none w-40 focus:border-accent placeholder:text-text-muted"
        />
      </div>

      {/* Table — tabIndex makes it focusable so j/k/Enter keyboard nav activates on focus */}
      <div
        ref={tableRef}
        tabIndex={0}
        onKeyDown={onKeyDown}
        className="rounded-xl border border-border-subtle bg-surface-secondary overflow-auto max-h-[calc(100vh-260px)] outline-none focus:ring-1 focus:ring-accent/30"
      >
        <table className="w-full border-collapse">
          <thead>
            <tr>
              {([
                ['ticker', 'Ticker', false],
                ['name', 'Name', false],
                ['sector', 'Sector', false],
                ['close', 'Price', true],
                ['changePct', 'Chg%', true],
                ['marketCap', 'Mkt Cap', true],
                ['pe', 'P/E', true],
                ['revenue', 'Revenue', true],
                ['grossMargin', 'Gross %', true],
                ['netMargin', 'Net %', true],
                ['volume', 'Volume', true],
              ] as const).map(([key, label, isRight]) => (
                <th
                  key={key}
                  onClick={() => key !== 'name' && toggleSort(key as SortKey)}
                  className={cn(
                    'px-3.5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-text-muted',
                    'border-b border-border-default sticky top-0 bg-surface-secondary z-[1]',
                    'whitespace-nowrap select-none cursor-pointer hover:text-text-secondary transition-colors duration-[120ms]',
                    isRight && 'text-right',
                    key === 'name' && 'cursor-default',
                  )}
                >
                  {label} {key !== 'name' && <SortIcon col={key as SortKey} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(() => {
              const virtualItems = rowVirtualizer.getVirtualItems();
              const paddingTop = virtualItems.length > 0 ? (virtualItems[0]?.start ?? 0) : 0;
              const paddingBottom = virtualItems.length > 0
                ? rowVirtualizer.getTotalSize() - (virtualItems[virtualItems.length - 1]?.end ?? 0)
                : 0;
              return (
                <>
                  {paddingTop > 0 && <tr><td colSpan={11} style={{ height: paddingTop, padding: 0, border: 'none' }} /></tr>}
                  {virtualItems.map((virtualRow) => {
                    const r = filtered[virtualRow.index]!;
                    const idx = virtualRow.index;
                    return (
                      <tr
                        key={r.ticker}
                        data-index={virtualRow.index}
                        data-nav-row
                        onClick={() => navigate(`/ticker/${r.ticker}`)}
                        tabIndex={0}
                        role="link"
                        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/ticker/${r.ticker}`); }}
                        className={cn(
                    'cursor-pointer transition-colors duration-[120ms] hover:bg-surface-tertiary',
                    idx === selectedIndex && 'bg-accent-glow',
                  )}
                >
                  <td className="px-3.5 py-2.5 border-b border-border-subtle font-mono font-bold text-accent text-[14px]">
                    {r.ticker}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-text-secondary max-w-[240px] truncate">
                    {r.name.slice(0, 30)}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-[12px] text-text-muted">
                    {r.sector}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-right font-mono">
                    {formatCurrency(r.close)}
                  </td>
                  <td className={cn(
                    'px-3.5 py-2.5 border-b border-border-subtle text-right font-mono font-semibold',
                    r.changePct >= 0 ? 'text-positive' : 'text-negative',
                  )}>
                    {formatPercent(r.changePct)}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-right font-mono">
                    {formatLargeNumber(r.marketCap)}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-right font-mono text-text-muted">
                    {r.pe != null ? r.pe.toFixed(1) : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-right font-mono">
                    {r.revenue != null ? formatLargeNumber(r.revenue) : '—'}
                  </td>
                  <td className={cn('px-3.5 py-2.5 border-b border-border-subtle text-right font-mono', (r.grossMargin ?? 0) >= 50 && 'text-positive')}>
                    {r.grossMargin != null ? `${r.grossMargin}%` : '—'}
                  </td>
                  <td className={cn('px-3.5 py-2.5 border-b border-border-subtle text-right font-mono', (r.netMargin ?? 0) >= 0 ? 'text-positive' : 'text-negative')}>
                    {r.netMargin != null ? `${r.netMargin}%` : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 border-b border-border-subtle text-right font-mono text-text-muted">
                    {formatLargeNumber(r.volume)}
                  </td>
                      </tr>
                    );
                  })}
                  {paddingBottom > 0 && <tr><td colSpan={11} style={{ height: paddingBottom, padding: 0, border: 'none' }} /></tr>}
                </>
              );
            })()}
          </tbody>
        </table>
      </div>
    </PageShell>
  );
}
