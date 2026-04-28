import { useQuery } from '@tanstack/react-query';
import { getScreenerData } from '@/lib/sdk';

export function useScreener() {
  return useQuery({
    queryKey: ['screener'],
    queryFn: () => getScreenerData(),
    staleTime: 120_000,
  });
}
