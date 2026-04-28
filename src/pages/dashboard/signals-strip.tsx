import { useNavigate } from 'react-router-dom';
import { formatLargeNumber } from '@dataplat/sdk';
import type { NotableInsiderBuy, UpcomingDividend } from '@/hooks/use-dashboard-data';
import { Card, CardTitle } from '@/components/ui/card';
import { Section } from '@/components/layout/section';
import { cn } from '@/lib/utils';

interface SignalsStripProps {
  insiderBuys: NotableInsiderBuy[];
  upcomingDividends: UpcomingDividend[];
}

export function SignalsStrip({ insiderBuys, upcomingDividends }: SignalsStripProps) {
  const navigate = useNavigate();

  return (
    <Section columns={2}>
      {/* Insider Buys */}
      <Card>
        <CardTitle className="text-chart-3">NOTABLE INSIDER BUYS · 14D</CardTitle>
        {insiderBuys.length === 0 ? (
          <div className="text-[13px] text-text-muted py-4 text-center">No notable insider buys</div>
        ) : (
          <div className="flex flex-col">
            {insiderBuys.map((b, i) => (
              <button
                key={`${b.ticker}-${i}`}
                onClick={() => navigate(`/ticker/${b.ticker}`)}
                className="flex items-center gap-2 px-1.5 py-2 rounded-md bg-transparent border-none cursor-pointer text-left w-full hover:bg-surface-tertiary transition-colors duration-[100ms]"
              >
                <span className="font-mono text-[13px] font-bold text-text-primary min-w-[48px]">
                  {b.ticker}
                </span>
                <span className="text-[12px] text-text-muted truncate flex-1">
                  {b.name.split(' ').slice(0, 2).join(' ')}
                  {b.title ? ` · ${b.title}` : ''}
                </span>
                <span className="text-[10px] font-bold font-mono px-1.5 py-0.5 rounded-sm text-positive bg-positive-dim">
                  BUY
                </span>
                {b.value != null && (
                  <span className="font-mono text-[13px] font-semibold text-positive">
                    ${formatLargeNumber(b.value)}
                  </span>
                )}
                <span className="font-mono text-[11px] text-text-muted">
                  {b.filedDate.slice(5)}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>

      {/* Upcoming Dividends */}
      <Card>
        <CardTitle className="text-chart-4">UPCOMING EX-DIVIDENDS · THIS WEEK</CardTitle>
        {upcomingDividends.length === 0 ? (
          <div className="text-[13px] text-text-muted py-4 text-center">No upcoming dividends</div>
        ) : (
          <div className="flex flex-col">
            {upcomingDividends.map((d, i) => (
              <button
                key={`${d.ticker}-${i}`}
                onClick={() => navigate(`/ticker/${d.ticker}`)}
                className="flex items-center gap-2 px-1.5 py-2 rounded-md bg-transparent border-none cursor-pointer text-left w-full hover:bg-surface-tertiary transition-colors duration-[100ms]"
              >
                <span className="font-mono text-[13px] font-bold text-text-primary min-w-[48px]">
                  {d.ticker}
                </span>
                <span className="text-[12px] text-text-muted truncate flex-1">
                  {d.name.slice(0, 25)}
                </span>
                <span className="font-mono text-[13px] font-semibold text-warning">
                  ${d.amount.toFixed(2)}
                </span>
                <span className="font-mono text-[11px] text-text-muted">
                  {d.exDate.slice(5)}
                </span>
              </button>
            ))}
          </div>
        )}
      </Card>
    </Section>
  );
}
