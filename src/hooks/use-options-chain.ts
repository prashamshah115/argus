import { useQuery } from '@tanstack/react-query';
import { getChainTable } from '@/lib/sdk';

export function useOptionsChain(underlying: string, expiration: string) {
  return useQuery({
    queryKey: ['chain', underlying, expiration],
    queryFn: () => getChainTable(underlying, expiration),
    staleTime: 30_000,
    enabled: !!underlying && !!expiration,
  });
}
