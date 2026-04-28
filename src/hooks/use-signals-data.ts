import { useQuery } from '@tanstack/react-query';
import {
  get52WeekHighs,
  get52WeekLows,
  getDividendChanges,
} from '@/lib/sdk';
import type { HighLowTicker, SDKDividendChange } from '@/lib/sdk';

export function useSignalsData() {
  return useQuery({
    queryKey: ['signals'],
    queryFn: async () => {
      const [highs, lows, divChanges] = await Promise.all([
        get52WeekHighs(25),
        get52WeekLows(25),
        getDividendChanges(30),
      ]);

      return { highs, lows, divChanges };
    },
    staleTime: 120_000,
  });
}

export type { HighLowTicker, SDKDividendChange as DividendChange };
