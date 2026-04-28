import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import { WATCHLIST_KEY, DEFAULT_WATCHLIST } from '@/lib/constants';
import { useLatestPrices } from './use-latest-prices';
import { useSparklines } from './use-sparklines';

function loadWatchlist(): string[] {
  try {
    const stored = localStorage.getItem(WATCHLIST_KEY);
    if (stored) return JSON.parse(stored) as string[];
  } catch { /* ignore */ }
  return [...DEFAULT_WATCHLIST];
}

function saveWatchlist(tickers: string[]) {
  localStorage.setItem(WATCHLIST_KEY, JSON.stringify(tickers));
}

export function useWatchlist() {
  const [tickers, setTickers] = useState<string[]>(loadWatchlist);
  const prices = useLatestPrices(tickers);
  const sparklines = useSparklines(tickers, 30);

  const add = useCallback((ticker: string) => {
    const upper = ticker.toUpperCase();
    setTickers((prev) => {
      if (prev.includes(upper) || prev.length >= 16) return prev;
      const next = [...prev, upper];
      saveWatchlist(next);
      toast.success(`${upper} added to watchlist`);
      return next;
    });
  }, []);

  const remove = useCallback((ticker: string) => {
    setTickers((prev) => {
      const next = prev.filter((t) => t !== ticker);
      saveWatchlist(next);
      return next;
    });
  }, []);

  return {
    tickers,
    prices: prices.data ?? [],
    sparklines: sparklines.data ?? {},
    isLoading: prices.isLoading || sparklines.isLoading,
    add,
    remove,
  };
}
