import { useState } from 'react';
import type { ChainRow } from '@dataplat/sdk';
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
  const [selectedExp, setSelectedExp] = useState(() =>
    expirations.length > 2 ? expirations[2]! : expirations[0] ?? '',
  );

  const { data: chain = [], isLoading } = useOptionsChain(underlying, selectedExp);

  const filtered = chain.filter((r) =>
    !price || (r.strike >= price * 0.88 && r.strike <= price * 1.12),
  );

  const maxCallOI = Math.max(...filtered.map((r) => r.callOI), 1);
  const maxPutOI = Math.max(...filtered.map((r) => r.putOI), 1);

  let atmIdx = -1;
  if (price) {
    for (let i = 0; i < filtered.length; i++) {
      if (filtered[i]!.strike >= price) { atmIdx = i; break; }
    }
  }

  return (
    <div className="overflow-y-auto p-4">
      <Card>
        <div className="flex items-center justify-between mb-3 sticky top-0 z-[3] bg-surface-secondary pb-3">
          <CardTitle className="mb-0">OPTIONS CHAIN</CardTitle>
          <div className="flex gap-0.5 rounded-md bg-surface-tertiary p-0.5 overflow-x-auto">
            {expirations.slice(0, 12).map((exp) => (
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
        </div>

        {isLoading ? (
          <Skeleton className="h-[400px] w-full" />
        ) : filtered.length === 0 ? (
          <EmptyState title="Select an expiration" />
        ) : (
          <div className="overflow-x-auto max-h-[560px] overflow-y-auto">
            <table className="w-full border-collapse font-mono text-[13px]" style={{ tableLayout: 'fixed' }}>
              <thead>
                <tr>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-positive/60 border-b-2 border-border-default bg-surface-secondary text-right">Δ</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-positive/60 border-b-2 border-border-default bg-surface-secondary text-right">OI</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-warning/70 border-b-2 border-border-default bg-surface-secondary text-right">Vol</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-chart-8/80 border-b-2 border-border-default bg-surface-secondary text-right">Ask</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-chart-7/80 border-b-2 border-border-default bg-surface-secondary text-right">Bid</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-accent border-b-2 border-border-default bg-surface-secondary text-center">Strike</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-chart-7/80 border-b-2 border-border-default bg-surface-secondary text-right">Bid</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-chart-8/80 border-b-2 border-border-default bg-surface-secondary text-right">Ask</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-warning/70 border-b-2 border-border-default bg-surface-secondary text-right">Vol</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-negative/60 border-b-2 border-border-default bg-surface-secondary text-right">OI</th>
                  <th className="px-2 py-2.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-negative/60 border-b-2 border-border-default bg-surface-secondary text-right">Δ</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, i) => {
                  const callITM = price ? r.strike < price : false;
                  const putITM = price ? r.strike > price : false;
                  const showDivider = atmIdx === i && price;

                  return (
                    <ChainRowEl
                      key={r.strike}
                      row={r}
                      callITM={callITM}
                      putITM={putITM}
                      showDivider={!!showDivider}
                      price={price}
                      maxCallOI={maxCallOI}
                      maxPutOI={maxPutOI}
                      striped={i % 2 === 1}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function ChainRowEl({ row: r, callITM, putITM, showDivider, price, maxCallOI, maxPutOI, striped }: {
  row: ChainRow; callITM: boolean; putITM: boolean; showDivider?: boolean; price?: number;
  maxCallOI: number; maxPutOI: number; striped: boolean;
}) {
  const itmBg = 'bg-white/[0.03]';
  const callBg = callITM ? itmBg : '';
  const putBg = putITM ? itmBg : '';

  const callOIIntensity = maxCallOI > 0 ? Math.min(r.callOI / maxCallOI, 1) * 0.35 : 0;
  const putOIIntensity = maxPutOI > 0 ? Math.min(r.putOI / maxPutOI, 1) * 0.35 : 0;

  return (
    <>
      {showDivider && (
        <tr className="bg-surface-tertiary">
          <td colSpan={5} className="px-2 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-positive border-y-2 border-accent text-left">▲ ITM</td>
          <td className="px-2 py-1.5 font-mono text-[12px] font-bold text-accent text-center bg-accent-glow border-y-2 border-accent">
            {price ? `$${price.toFixed(2)}` : ''}
          </td>
          <td colSpan={5} className="px-2 py-1.5 font-mono text-[11px] font-bold tracking-[0.06em] text-negative border-y-2 border-accent text-right">ITM ▼</td>
        </tr>
      )}
      <tr className={cn('hover:bg-white/[0.03] transition-colors duration-[80ms]', striped && 'bg-white/[0.015]')}>
        <td className={cn('px-2 py-1 text-right text-text-muted text-[12px] border-b border-border-subtle', callBg)}>{r.callDelta.toFixed(2)}</td>
        <td
          className={cn('px-2 py-1 text-right border-b border-border-subtle', callBg)}
          style={callOIIntensity > 0.01 ? { background: `rgba(52, 211, 153, ${callOIIntensity})` } : undefined}
        >{formatLargeNumber(r.callOI)}</td>
        <td className={cn('px-2 py-1 text-right text-warning border-b border-border-subtle', callBg)}>{formatLargeNumber(r.callVolume)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-8 border-b border-border-subtle', callBg)}>{r.callAsk.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-7 border-b border-border-subtle', callBg)}>{r.callBid.toFixed(2)}</td>
        <td className="px-2 py-1 text-center font-bold text-text-primary bg-accent/[0.03] border-x border-border-subtle border-b border-border-subtle">{r.strike}</td>
        <td className={cn('px-2 py-1 text-right text-chart-7 border-b border-border-subtle', putBg)}>{r.putBid.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-chart-8 border-b border-border-subtle', putBg)}>{r.putAsk.toFixed(2)}</td>
        <td className={cn('px-2 py-1 text-right text-warning border-b border-border-subtle', putBg)}>{formatLargeNumber(r.putVolume)}</td>
        <td
          className={cn('px-2 py-1 text-right border-b border-border-subtle', putBg)}
          style={putOIIntensity > 0.01 ? { background: `rgba(248, 113, 113, ${putOIIntensity})` } : undefined}
        >{formatLargeNumber(r.putOI)}</td>
        <td className={cn('px-2 py-1 text-right text-text-muted text-[12px] border-b border-border-subtle', putBg)}>{r.putDelta.toFixed(2)}</td>
      </tr>
    </>
  );
}
