import { useRef } from 'react';
import type { UnusualContract } from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';
import { Activity, Zap } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/data/empty-state';
import { Section } from '@/components/layout/section';
import { cn } from '@/lib/utils';

interface FlowTabProps {
  unusual: UnusualContract[];
  volGtOI: UnusualContract[];
}

function FlowTable({ data, showVolRatio }: { data: UnusualContract[]; showVolRatio?: boolean }) {
  const parentRef = useRef<HTMLDivElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: data.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 36,
    overscan: 8,
  });

  if (data.length === 0) return null;

  return (
    <div
      ref={parentRef}
      className="overflow-y-auto max-h-[calc(100vh-220px)]"
    >
      <table className="w-full border-collapse">
        <thead className="sticky top-0 z-10 bg-surface-secondary">
          <tr>
            {['Type', 'Strike', 'Exp', 'DTE', 'Volume', showVolRatio ? 'Avg 20d' : 'OI', showVolRatio ? 'Ratio' : 'V/OI', 'IV'].map((h) => (
              <th key={h} className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted border-b border-border-default bg-surface-secondary text-left last:text-right">
                {h}
              </th>
            ))}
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
                  <tr><td colSpan={8} style={{ height: `${paddingTop}px`, padding: 0, border: 'none' }} /></tr>
                )}
                {virtualItems.map((virtualRow) => {
                  const u = data[virtualRow.index]!;
                  return (
                    <tr
                      key={virtualRow.key}
                      className="hover:bg-surface-hover transition-colors duration-[120ms]"
                    >
                      <td className="px-2.5 py-2 border-b border-border-subtle">
                        <span className={cn(
                          'text-[10px] font-bold font-mono px-2 py-0.5 rounded-sm',
                          u.putCall === 'call' ? 'text-positive bg-positive-dim' : 'text-negative bg-negative-dim',
                        )}>
                          {u.putCall.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] font-semibold text-text-primary">
                        ${u.strike}
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] text-text-muted">
                        {u.expiration.slice(5)}
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] text-text-muted">
                        {u.dte}d
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] font-semibold text-warning">
                        {formatLargeNumber(u.volume)}
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] text-text-muted">
                        {showVolRatio ? formatLargeNumber(u.avgVolume20d) : formatLargeNumber(u.openInterest)}
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] font-bold text-chart-6">
                        {showVolRatio ? `${u.volRatio}x` : `${(u.volume / Math.max(u.openInterest, 1)).toFixed(1)}x`}
                      </td>
                      <td className="px-2.5 py-2 border-b border-border-subtle font-mono text-[13px] text-chart-8 text-right">
                        {(u.impliedVol * 100).toFixed(0)}%
                      </td>
                    </tr>
                  );
                })}
                {paddingBottom > 0 && (
                  <tr><td colSpan={8} style={{ height: `${paddingBottom}px`, padding: 0, border: 'none' }} /></tr>
                )}
              </>
            );
          })()}
        </tbody>
      </table>
    </div>
  );
}

export function FlowTab({ unusual, volGtOI }: FlowTabProps) {
  // Filter out expired contracts
  const today = new Date().toISOString().slice(0, 10);
  const activeUnusual = unusual.filter(u => u.expiration >= today && u.dte >= 0);
  const activeVolGtOI = volGtOI.filter(u => u.expiration >= today && u.dte >= 0);

  return (
    <div className="overflow-y-auto p-4">
      <Section columns={2}>
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Activity size={14} strokeWidth={1.8} className="text-chart-6" />
            <CardTitle className="mb-0">UNUSUAL ACTIVITY · VOLUME SPIKES</CardTitle>
          </div>
          {activeUnusual.length === 0 ? (
            <EmptyState title="No unusual activity detected" />
          ) : (
            <FlowTable data={activeUnusual} showVolRatio />
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Zap size={14} strokeWidth={1.8} className="text-chart-7" />
            <CardTitle className="mb-0">NEW POSITIONS · VOLUME {'>'} OPEN INTEREST</CardTitle>
          </div>
          {activeVolGtOI.length === 0 ? (
            <EmptyState title="No vol > OI contracts" />
          ) : (
            <FlowTable data={activeVolGtOI} />
          )}
        </Card>
      </Section>
    </div>
  );
}
