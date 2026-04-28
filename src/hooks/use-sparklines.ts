import { useQuery } from '@tanstack/react-query';
import { getSparklines } from '@/lib/sdk';
import type { MiniBar } from '@dataplat/sdk';

export function useSparklines(tickers: string[], days = 30) {
  return useQuery<Record<string, MiniBar[]>>({
    queryKey: ['sparklines', ...tickers.slice().sort(), days],
    queryFn: () => getSparklines(tickers, days),
    staleTime: 60_000,
    enabled: tickers.length > 0,
  });
}
