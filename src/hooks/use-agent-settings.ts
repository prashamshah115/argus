import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  clearApiKey,
  getSettings,
  setApiKey,
  setModel,
  setSystemPrompt,
} from '@/lib/agent';
import type { AgentSettingsSnapshot } from '@/types/agent';

const KEY = ['agent', 'settings'] as const;

export function useAgentSettings() {
  return useQuery<AgentSettingsSnapshot>({
    queryKey: KEY,
    queryFn: getSettings,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useSetApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (plain: string) => setApiKey(plain),
    onSuccess: (snap) => qc.setQueryData(KEY, snap),
  });
}

export function useClearApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => clearApiKey(),
    onSuccess: (snap) => qc.setQueryData(KEY, snap),
  });
}

export function useSetModel() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => setModel(id),
    onSuccess: (snap) => qc.setQueryData(KEY, snap),
  });
}

export function useSetSystemPrompt() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (value: string | null) => setSystemPrompt(value),
    onSuccess: (snap) => qc.setQueryData(KEY, snap),
  });
}
