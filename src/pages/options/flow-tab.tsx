import type { UnusualContract } from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';
import { Activity, Zap } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/data/empty-state';
import { Section } from '@/components/layout/section';
import { cn } from '@/lib/utils';

interface FlowTabProps {
  unusual: UnusualContract[];
  volGtOI: UnusualContract[];
}

function FlowTable({ data, showVolRatio }: { data: UnusualContract[]; showVolRatio?: boolean }) {
  return (
    <table className="w-full border-collapse">
      <thead>
        <tr>
          {['Type', 'Strike', 'Exp', 'DTE', 'Volume', showVolRatio ? 'Avg 20d' : 'OI', showVolRatio ? 'Ratio' : 'V/OI', 'IV'].map((h) => (
            <th key={h} className="px-2.5 py-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted border-b border-border-default text-left last:text-right">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {data.map((u, i) => (
          <tr key={i} className="hover:bg-surface-tertiary transition-colors duration-[100ms]">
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
        ))}
      </tbody>
    </table>
  );
}

export function FlowTab({ unusual, volGtOI }: FlowTabProps) {
  return (
    <div className="overflow-y-auto p-4">
      <Section columns={2}>
        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Activity size={14} strokeWidth={1.8} className="text-chart-6" />
            <CardTitle className="mb-0">UNUSUAL ACTIVITY · VOLUME SPIKES</CardTitle>
          </div>
          {unusual.length === 0 ? (
            <EmptyState title="No unusual activity detected" />
          ) : (
            <FlowTable data={unusual} showVolRatio />
          )}
        </Card>

        <Card>
          <div className="flex items-center gap-2 mb-3">
            <Zap size={14} strokeWidth={1.8} className="text-chart-7" />
            <CardTitle className="mb-0">NEW POSITIONS · VOLUME {'>'} OPEN INTEREST</CardTitle>
          </div>
          {volGtOI.length === 0 ? (
            <EmptyState title="No vol > OI contracts" />
          ) : (
            <FlowTable data={volGtOI} />
          )}
        </Card>
      </Section>
    </div>
  );
}
