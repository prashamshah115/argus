import { useQuery } from '@tanstack/react-query';
import { getLatestPrices } from '@/lib/sdk';
import type { LatestPrice } from '@dataplat/sdk';

export function useLatestPrices(tickers: string[]) {
  return useQuery<LatestPrice[]>({
    queryKey: ['prices', ...tickers.slice().sort()],
    queryFn: () => getLatestPrices(tickers),
    staleTime: 60_000,
    enabled: tickers.length > 0,
  });
}
