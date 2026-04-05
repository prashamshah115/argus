import { useQuery } from '@tanstack/react-query';
import { getDilutionSnapshot, getDilutionTimeSeries } from '@/lib/sdk';

export function useDilutionData(ticker: string | undefined) {
  return useQuery({
    queryKey: ['dilution-data', ticker],
    queryFn: async () => {
      const [snapshot, timeSeries] = await Promise.all([
        getDilutionSnapshot(ticker!),
        getDilutionTimeSeries(ticker!, 'quarterly'),
      ]);

      return { snapshot, timeSeries };
    },
    staleTime: 300_000,
    enabled: !!ticker,
  });
}
