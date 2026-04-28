import { useQuery } from '@tanstack/react-query';
import {
  getInsiderTrades,
  getInsiderMonthly,
  getInstitutionalHolders,
  getMaterialEvents,
  getSecFilings,
  getDilutionSnapshot,
} from '@/lib/sdk';

export function useSecData(ticker: string | undefined) {
  return useQuery({
    queryKey: ['sec-data', ticker],
    queryFn: async () => {
      const [insiderTrades, insiderMonthly, holders, events, filings, dilution] = await Promise.all([
        getInsiderTrades(ticker!, 365, 50),
        getInsiderMonthly(ticker!, 730),
        getInstitutionalHolders(ticker!, 20),
        getMaterialEvents(ticker!, 730, 30),
        getSecFilings(ticker!, 730, 40),
        getDilutionSnapshot(ticker!),
      ]);

      return { insiderTrades, insiderMonthly, holders, events, filings, dilution };
    },
    staleTime: 300_000,
    enabled: !!ticker,
  });
}
