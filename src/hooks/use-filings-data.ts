import { useQuery } from '@tanstack/react-query';
import {
  getInsiderTrades,
  getInstitutionalHolders,
  getMaterialEvents,
  getSecFilings,
} from '@/lib/sdk';

export function useFilingsData(ticker: string | undefined) {
  return useQuery({
    queryKey: ['filings-data', ticker],
    queryFn: async () => {
      const [insiderTrades, holders, events, filings] = await Promise.all([
        getInsiderTrades(ticker!, 730, 200),
        getInstitutionalHolders(ticker!, 20),
        getMaterialEvents(ticker!, 730, 100),
        getSecFilings(ticker!, 730, 200),
      ]);

      return { insiderTrades, holders, events, filings };
    },
    staleTime: 300_000,
    enabled: !!ticker,
  });
}
