import { useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { formatCurrency, formatLargeNumber } from '@dataplat/sdk';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { Card, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { MoverRow } from '@/components/data/mover-row';
import { EmptyState } from '@/components/data/empty-state';
import { useSignalsData } from '@/hooks/use-signals-data';
import { cn } from '@/lib/utils';

export function SignalsPage() {
  const navigate = useNavigate();
  const { data, isLoading, isError, refetch } = useSignalsData();

  if (isError) {
    return (
      <PageShell header={<PageHeader icon={<Zap size={18} strokeWidth={1.8} />} title="Signals" />}>
        <ErrorState
          title="Signals unavailable"
          description="Could not load signal data. Check your connection and try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  if (isLoading || !data) {
    return (
      <PageShell header={<PageHeader icon={<Zap size={18} strokeWidth={1.8} />} title="Signals" />}>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-[400px]" />
          <Skeleton className="h-[400px]" />
        </div>
        <Skeleton className="h-[300px]" />
      </PageShell>
    );
  }

  const { highs, lows, divChanges } = data;

  return (
    <PageShell
      header={
        <PageHeader
          icon={<Zap size={18} strokeWidth={1.8} />}
          title="Signals"
          subtitle={`${highs.length} new highs · ${lows.length} new lows`}
        />
      }
    >
      {/* 52-Week Highs & Lows */}
      <Section columns={2}>
        <Card className="border-t-2 border-t-positive">
          <CardTitle className="text-positive">NEW 52-WEEK HIGHS</CardTitle>
          {highs.length === 0 ? (
            <EmptyState title="No new highs today" />
          ) : (
            highs.map((h, i) => (
              <MoverRow
                key={`${h.ticker}-${i}`}
                rank={i + 1}
                ticker={h.ticker}
                name={h.name}
                price={h.close}
                changePct={h.changePct}
                onClick={() => navigate(`/ticker/${h.ticker}`)}
              />
            ))
          )}
        </Card>

        <Card className="border-t-2 border-t-negative">
          <CardTitle className="text-negative">NEW 52-WEEK LOWS</CardTitle>
          {lows.length === 0 ? (
            <EmptyState title="No new lows today" />
          ) : (
            lows.map((l, i) => (
              <MoverRow
                key={`${l.ticker}-${i}`}
                rank={i + 1}
                ticker={l.ticker}
                name={l.name}
                price={l.close}
                changePct={l.changePct}
                onClick={() => navigate(`/ticker/${l.ticker}`)}
              />
            ))
          )}
        </Card>
      </Section>

      {/* Dividend Changes */}
      <Card>
        <CardTitle>DIVIDEND CHANGES · LAST 12 MONTHS</CardTitle>
        {divChanges.length === 0 ? (
          <EmptyState title="No dividend changes found" />
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr>
                {['Ticker', 'Name', 'Previous', 'Latest', 'Change', 'Ex-Date'].map((h) => (
                  <th
                    key={h}
                    className={cn(
                      'px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-text-muted border-b border-border-default text-left',
                      ['Previous', 'Latest', 'Change', 'Ex-Date'].includes(h) && 'text-right',
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {divChanges.map((d, i) => (
                <tr
                  key={`${d.ticker}-${d.exDate}-${i}`}
                  onClick={() => navigate(`/ticker/${d.ticker}`)}
                  tabIndex={0}
                  role="link"
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') navigate(`/ticker/${d.ticker}`); }}
                  className={cn(
                    'cursor-pointer transition-colors duration-[80ms]',
                    d.changePct > 0 ? 'bg-positive/[0.04] hover:bg-positive-dim' : 'bg-negative/[0.04] hover:bg-negative-dim',
                  )}
                >
                  <td className="px-3 py-2 border-b border-border-subtle font-mono font-bold text-accent text-[14px]">
                    {d.ticker}
                  </td>
                  <td className="px-3 py-2 border-b border-border-subtle text-text-secondary max-w-[240px] truncate">
                    {d.name.slice(0, 25)}
                  </td>
                  <td className="px-3 py-2 border-b border-border-subtle text-right font-mono text-[13px]">
                    ${d.prevAmount.toFixed(4)}
                  </td>
                  <td className="px-3 py-2 border-b border-border-subtle text-right font-mono text-[13px]">
                    ${d.latestAmount.toFixed(4)}
                  </td>
                  <td className={cn(
                    'px-3 py-2 border-b border-border-subtle text-right font-mono text-[13px] font-semibold',
                    d.changePct > 0 ? 'text-positive' : 'text-negative',
                  )}>
                    {d.changePct > 0 ? '▲' : '▼'} {Math.abs(d.changePct).toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 border-b border-border-subtle text-right font-mono text-[13px] text-text-muted">
                    {d.exDate}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </PageShell>
  );
}
