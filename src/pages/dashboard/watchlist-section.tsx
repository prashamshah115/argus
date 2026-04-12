import { useNavigate } from 'react-router-dom';
import { formatCurrency } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';
import { TickerSearchInput } from '@/components/data/ticker-search-input';
import { useWatchlist } from '@/hooks/use-watchlist';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export function WatchlistSection() {
  const navigate = useNavigate();
  const { tickers, prices, sparklines, add, remove } = useWatchlist();

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <CardTitle className="mb-0">WATCHLIST</CardTitle>
        <TickerSearchInput
          onSelect={(t) => add(t)}
          excludeTickers={tickers}
          placeholder="Add ticker"
          dropdownAlign="right"
        />
      </div>

      <div className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-2">
        {tickers.map((ticker) => {
          const p = prices.find((wp) => wp.ticker === ticker);
          return (
            <div
              key={ticker}
              className="group relative rounded-lg bg-surface-tertiary border border-transparent hover:border-border-default hover:bg-surface-hover transition-colors duration-[120ms]"
            >
              <button
                onClick={() => navigate(`/ticker/${ticker}`)}
                className="flex flex-col w-full p-3 bg-transparent border-none cursor-pointer text-left"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="font-mono text-[12px] font-bold text-text-primary">{ticker}</span>
                  <Sparkline data={sparklines[ticker] ?? []} width={64} height={24} />
                </div>
                <div className="font-mono text-[18px] font-medium text-text-primary mb-0.5">
                  {p ? formatCurrency(p.close) : '—'}
                </div>
                {p && <ChangeBadge value={p.changePct} />}
              </button>
              <button
                onClick={() => remove(ticker)}
                aria-label={`Remove ${ticker} from watchlist`}
                className="absolute top-1.5 right-1.5 h-[18px] w-[18px] rounded-sm flex items-center justify-center bg-transparent border-none text-text-muted cursor-pointer opacity-0 group-hover:opacity-100 hover:text-negative hover:bg-negative-dim transition-all duration-[120ms]"
              >
                <X size={10} strokeWidth={1.8} />
              </button>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
