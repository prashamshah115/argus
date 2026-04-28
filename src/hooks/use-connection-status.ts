import { useQuery } from '@tanstack/react-query';
import { ping } from '@/lib/sdk';

export function useConnectionStatus() {
  const { data: connected = null } = useQuery({
    queryKey: ['ping'],
    queryFn: () => ping(),
    staleTime: 30_000,
    refetchInterval: 30_000,
    retry: false,
  });

  return { connected };
}
