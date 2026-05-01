import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listModels, refreshModels } from '@/lib/agent';
import type { ModelEntry } from '@/types/agent';

const KEY = ['agent', 'models'] as const;

export function useModels() {
  return useQuery<ModelEntry[]>({
    queryKey: KEY,
    queryFn: () => listModels(),
    staleTime: 24 * 60 * 60 * 1000,
    gcTime: Infinity,
  });
}

export function useRefreshModels() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => refreshModels(),
    onSuccess: (models) => qc.setQueryData(KEY, models),
  });
}
