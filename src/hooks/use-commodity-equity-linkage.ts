import { useQuery } from '@tanstack/react-query';
import { getCommodityEquityLinkage } from '@/lib/sdk';

export function useCommodityEquityLinkage(
  commodityTicker: string | undefined,
  equityTickers: string[],
  lookbackDays = 365,
) {
  return useQuery({
    queryKey: [
      'commodity-equity-linkage',
      commodityTicker,
      equityTickers.slice().sort().join(','),
      lookbackDays,
    ],
    queryFn: () => getCommodityEquityLinkage(commodityTicker!, equityTickers, lookbackDays),
    staleTime: 300_000,
    enabled: !!commodityTicker && equityTickers.length > 0,
  });
}
