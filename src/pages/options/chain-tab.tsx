import { useState, useRef } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import type { ChainRow } from '@dataplat/sdk';
import { useKeyboardNavigation } from '@/hooks/use-keyboard-navigation';
import { formatLargeNumber } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/data/empty-state';
import { useOptionsChain } from '@/hooks/use-options-chain';
import { cn } from '@/lib/utils';

interface ChainTabProps {
  underlying: string;
  expirations: string[];
  price?: number;
}

export function ChainTab({ underlying, expirations, price }: ChainTabProps) {
  // Filter out expired expirations
  const today = new Date().toISOString().slice(0, 10);
  const activeExpirations = expirations.filter(exp => exp >= today);

  const [selectedExp, setSelectedExp] = useState(() =>
    activeExpirations.length > 2 ? activeExpirations[2]! : activeExpirations[0] ?? '',
  );
  const [selectedSide, setSelectedSide] = useState<'call' | 'put'>('call');
  const [strikeRange, setStrikeRange] = useState<number>(0.12);
  const tableRef = useRef<HTMLTableElement>(null);
  const parentRef = useRef<HTMLDivElement>(null);

  const { data: chain = [], isLoading } = useOptionsChain(underlying, selectedExp);

  const filtered = strikeRange > 0
    ? chain.filter((r) => !price || (r.strike >= price * (1 - strikeRange) && r.strike <= price * (1 + strikeRange)))
    : chain;

  const maxCallOI = Math.max(...filtered.map((r) => r.callOI), 1);
  const maxPutOI = Math.max(...filtered.map((r) => r.putOI), 1);

  let atmIdx = -1;
  if (price) {
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i]!.strike >= price) { atmIdx = i; break; }
    }
  }

  const { selectedIndex: selectedStrike, onKeyDown: navKeyDown } = useKeyboardNavigation({
    items: filtered,
    onSelect: () => { /* highlight only — no navigation on enter */ },
    containerRef: tableRef,
  });

  const rowVirtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 8,
  });

  function handleKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!e.metaKey && !e.ctrlKey) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setSelectedSide('call'); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); setSelectedSide('put'); return; }
    }
    navKeyDown(e);
  }

  return (
    <div className="overflow-y-auto p-4">
      <Card>
        <div className="flex items-center justify-between mb-3 sticky top-0 z-[3] bg-surface-secondary pb-3">
          <CardTitle className="mb-0">OPTIONS CHAIN</CardTitle>
          <div className="flex items-center gap-3">
            <div className="flex gap-0.5 rounded-md bg-surface-tertiary p-0.5 overflow-x-auto max-w-[55vw]">
              {activeExpirations.map((exp) => (
                <button
                  key={exp}
                  onClick={() => setSelectedExp(exp)}
                  className={cn(
                    'px-2.5 py-1 rounded-sm border-none font-mono text-[11px] font-medium cursor-pointer whitespace-nowrap transition-all duration-[120ms]',
                    selectedExp === exp
                      ? 'bg-accent-glow text-accent font-semibold'
                      : 'bg-transparent text-text-muted hover:text-text-secondary',
                  )}
                >
                  {exp.slice(5)}
                </button>
              ))}
            </div>
            {price ? (
              <div className="flex gap-0.5 rounded-md bg-surface-tertiary p-0.5 shrink-0">
                {([8, 12, 20] as const).map((pct) => (
                  <button
                    key={pct}
                    onClick={() => setStrikeRange(pct / 100)}
                    className={cn(
                      'px-2 py-1 rounded-sm border-none font-mono text-[10px] font-medium cursor-pointer transition-all duration-[120ms]',
                      strikeRange === pct / 100
                        ? 'bg-surface-hover text-text-primary font-semibold'
                        : 'bg-transparent text-text-muted hover:text-text-secondary',
                    )}
                  >
                    ±{pct}%
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : filtered.length === 0 ? (
          <EmptyState title="Select an expiration" />
        ) : (
          <div
            ref={parentRef}
            tabIndex={0}
            onKeyDown={handleKeyDown}
            className="overflow-x-auto max-h-[560px] overflow-y-auto outline-none focus:ring-1 focus:ring-accent/30 rounded-sm"
          >
            <table ref={tableRef} className="w-full border-collapse font-mono text-[13px]" style={{ tableLayout: 'fixed' }}>
              <thead className="sticky top-0 z-10 bg-surface-secondary">
                <tr>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-positive/60 border-b border-border-default bg-surface-secondary text-right">Δ</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-positive/60 border-b border-border-default bg-surface-secondary text-right">OI</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-warning/70 border-b border-border-default bg-surface-secondary text-right">Vol</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-chart-8/80 border-b border-border-default bg-surface-secondary text-right">Ask</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-chart-7/80 border-b border-border-default bg-surface-secondary text-right">Bid</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-accent border-b border-border-default bg-surface-secondary text-center">Strike</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-chart-7/80 border-b border-border-default bg-surface-secondary text-right">Bid</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-chart-8/80 border-b border-border-default bg-surface-secondary text-right">Ask</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-warning/70 border-b border-border-default bg-surface-secondary text-right">Vol</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-negative/60 border-b border-border-default bg-surface-secondary text-right">OI</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-negative/60 border-b border-border-default bg-surface-secondary text-right">Δ</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const virtualItems = rowVirtualizer.getVirtualItems();
                  const paddingTop = virtualItems.length > 0 ? virtualItems[0]!.start : 0;
                  const paddingBottom = virtualItems.length > 0
                    ? rowVirtualizer.getTotalSize() - virtualItems[virtualItems.length - 1]!.end
                    : 0;

                  return (
                    <>
                      {paddingTop > 0 && (
                        <tr>
                          <td colSpan={11} style={{ height: `${paddingTop}px`, padding: 0, border: 'none' }} />
                        </tr>
                      )}
                      {virtualItems.map((virtualRow) => {
                        const i = virtualRow.index;
                        const r = filtered[i]!;
                        const callITM = price ? r.strike < price : false;
                        const putITM = price ? r.strike > price : false;
                        const showDivider = atmIdx === i && price;

                        return (
                          <ChainRowEl
                            key={virtualRow.key}
                            row={r}
                            callITM={callITM}
                            putITM={putITM}
                            showDivider={!!showDivider}
                            price={price}
                            maxCallOI={maxCallOI}
                            maxPutOI={maxPutOI}
                            striped={i % 2 === 1}
                            isSelected={i === selectedStrike}
                            selectedSide={selectedSide}
                          />
                        );
                      })}
                      {paddingBottom > 0 && (
                        <tr>
                          <td colSpan={11} style={{ height: `${paddingBottom}px`, padding: 0, border: 'none' }} />
                        </tr>
                      )}
                    </>
                  );
                })()}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function ChainRowEl({ row: r, callITM, putITM, showDivider, price, maxCallOI, maxPutOI, striped, isSelected, selectedSide }: {
  row: ChainRow; callITM: boolean; putITM: boolean; showDivider?: boolean; price?: number;
  maxCallOI: number; maxPutOI: number; striped: boolean;
  isSelected?: boolean; selectedSide?: 'call' | 'put';
}) {
  // When selected, highlight the active side with accent-glow; keep ITM bg otherwise
  const callBg = isSelected && selectedSide === 'call'
    ? 'bg-accent-glow'
    : callITM ? 'bg-surface-tertiary' : '';
  const putBg = isSelected && selectedSide === 'put'
    ? 'bg-accent-glow'
    : putITM ? 'bg-surface-tertiary' : '';

  const callOIIntensity = maxCallOI > 0 ? Math.min(r.callOI / maxCallOI, 1) * 0.35 : 0;
  const putOIIntensity = maxPutOI > 0 ? Math.min(r.putOI / maxPutOI, 1) * 0.35 : 0;

  return (
    <>
      {showDivider && (
        <tr className="bg-surface-tertiary">
          <td colSpan={5} className="px-2 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-positive border-y border-accent text-left">▲ ITM</td>
          <td className="px-2 py-1.5 font-mono text-[12px] font-bold text-accent text-center bg-accent-glow border-y border-accent">
            {price ? `$${price.toFixed(2)}` : ''}
          </td>
          <td colSpan={5} className="px-2 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-negative border-y border-accent text-right">ITM ▼</td>
        </tr>
      )}
      <tr
        data-nav-row
        className={cn(
          'hover:bg-surface-hover transition-colors duration-[120ms]',
          striped && !isSelected && 'bg-surface-tertiary/50',
          isSelected && 'bg-accent-glow/50',
        )}
      >
        <td className={cn('px-2 py-1 text-right text-text-muted text-[12px] border-b border-border-subtle', callBg)}>{r.callDelta.toFixed(2)}</td>
        <td
          className={cn('px-2 py-1 text-right border-b border-border-subtle', callBg)}
          style={callOIIntensity > 0.01 ? { background: `color-mix(in srgb, var(--color-positive) ${callOIIntensity * 100}%, transparent)` } : undefined}
        >{formatLargeNumber(r.callOI)}</td>
        <td className={cn('px-2 py-1 text-right text-warning border-b border-border-subtle', callBg)}>{formatLargeNumber(r.callVolume)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-8 border-b border-border-subtle', callBg)}>{r.callAsk.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-7 border-b border-border-subtle', callBg)}>{r.callBid.toFixed(2)}</td>
        <td className="px-2 py-1 text-center font-bold text-text-primary bg-accent/[0.04] border-x border-border-subtle border-b border-border-subtle">{r.strike}</td>
        <td className={cn('px-2 py-1 text-right text-chart-7 border-b border-border-subtle', putBg)}>{r.putBid.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-8 border-b border-border-subtle', putBg)}>{r.putAsk.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-warning border-b border-border-subtle', putBg)}>{formatLargeNumber(r.putVolume)}</td>
        <td
          className={cn('px-2 py-1 text-right border-b border-border-subtle', putBg)}
          style={putOIIntensity > 0.01 ? { background: `color-mix(in srgb, var(--color-negative) ${putOIIntensity * 100}%, transparent)` } : undefined}
        >{formatLargeNumber(r.putOI)}</td>
        <td className={cn('px-2 py-1 text-right text-text-muted text-[12px] border-b border-border-subtle', putBg)}>{r.putDelta.toFixed(2)}</td>
      </tr>
    </>
  );
}
