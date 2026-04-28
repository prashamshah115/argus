import { useQuery } from '@tanstack/react-query';
import {
  getTreasuryYields,
  getYieldCurve,
  getInflation,
  getLaborMarket,
  getInflationExpectations,
} from '@/lib/sdk';

export function useMacroData() {
  return useQuery({
    queryKey: ['macro'],
    queryFn: async () => {
      const [yields, curve, inflation, labor, inflExp] = await Promise.all([
        getTreasuryYields({ start: '2020-01-01' }),
        getYieldCurve('2026-04-02'),
        getInflation({ start: '2000-01-01' }),
        getLaborMarket({ start: '2000-01-01' }),
        getInflationExpectations({ start: '2000-01-01' }),
      ]);

      return { yields, curve, inflation, labor, inflExp };
    },
    staleTime: 300_000,
  });
}
