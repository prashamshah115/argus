import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { formatCurrency } from '@dataplat/sdk';
import { searchTickers } from '@/lib/sdk';
import type { UniverseEntry } from '@dataplat/sdk';
import { Card, CardTitle } from '@/components/ui/card';
import { ChangeBadge } from '@/components/data/change-badge';
import { Sparkline } from '@/components/charts/sparkline';
import { useWatchlist } from '@/hooks/use-watchlist';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';

export function WatchlistSection() {
  const navigate = useNavigate();
  const { tickers, prices, sparklines, add, remove } = useWatchlist();
  const [addInput, setAddInput] = useState('');
  const [suggestions, setSuggestions] = useState<UniverseEntry[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    if (addInput.length < 1) { setSuggestions([]); return; }
    const timeout = setTimeout(() => {
      searchTickers(addInput, 6).then((r) => {
        setSuggestions(r.filter((s) => !tickers.includes(s.ticker)));
        setShowDropdown(true);
      });
    }, 150);
    return () => clearTimeout(timeout);
  }, [addInput, tickers]);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <CardTitle className="mb-0">WATCHLIST</CardTitle>
        <div className="relative">
          <div className="flex items-center gap-1 rounded-pill bg-surface-tertiary border border-border-default px-2.5 py-1">
            <Plus size={12} strokeWidth={1.8} className="text-text-muted shrink-0" />
            <input
              placeholder="Add ticker"
              value={addInput}
              onChange={(e) => setAddInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => { if (e.key === 'Enter' && addInput.trim()) { add(addInput.trim()); setAddInput(''); } }}
              onFocus={() => { if (suggestions.length > 0) setShowDropdown(true); }}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              className="bg-transparent border-none outline-none text-text-primary font-mono text-[12px] w-20 placeholder:text-text-muted placeholder:font-sans"
            />
          </div>
          {showDropdown && suggestions.length > 0 && (
            <div className="absolute top-full right-0 mt-1 min-w-[220px] rounded-lg border border-chart-8 bg-surface-secondary z-50 overflow-hidden">
              {suggestions.map((s) => (
                <button
                  key={s.ticker}
                  onMouseDown={() => { add(s.ticker); setAddInput(''); }}
                  className="flex items-center gap-2 w-full px-3 py-2 text-left bg-transparent border-none cursor-pointer hover:bg-surface-tertiary transition-colors duration-[80ms]"
                >
                  <span className="font-mono text-[13px] font-bold text-text-primary min-w-[50px]">{s.ticker}</span>
                  <span className="text-[12px] text-text-muted truncate">{s.name.slice(0, 25)}</span>
                </button>
              ))}
            </div>
          )}
        </div>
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
                title="Remove"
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
