import { useMemo, useState } from 'react';
import { Check, Wrench, Search, RefreshCw } from 'lucide-react';
import { useAgentSettings, useSetModel } from '@/hooks/use-agent-settings';
import { useModels, useRefreshModels } from '@/hooks/use-models-catalog';
import { cn } from '@/lib/utils';
import type { ModelEntry } from '@/types/agent';

function formatContext(n: number): string {
  if (!n) return '—';
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function formatCost(n: number): string {
  if (!n) return '—';
  return `$${n.toFixed(2)}`;
}

/**
 * Inline model picker — search bar + scrollable list + custom-id fallback.
 * Designed to live directly inside the Settings modal (no popover).
 */
export function ModelPicker() {
  const { data: settings } = useAgentSettings();
  const { data: models, isLoading } = useModels();
  const setModel = useSetModel();
  const refresh = useRefreshModels();
  const [filter, setFilter] = useState('');
  const [customId, setCustomId] = useState('');

  const selectedId = settings?.selectedModelId;

  const filtered = useMemo<ModelEntry[]>(() => {
    if (!models) return [];
    const q = filter.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) =>
        m.id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.family.toLowerCase().includes(q),
    );
  }, [models, filter]);

  const onSubmitCustom = () => {
    const id = customId.trim();
    if (!id) return;
    setModel.mutate(id, {
      onSuccess: () => setCustomId(''),
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Search + refresh row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            size={12}
            strokeWidth={1.8}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
          />
          <input
            type="search"
            placeholder="Filter by name, id, or family…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className={cn(
              'w-full rounded-lg border border-border-default bg-surface-tertiary',
              'pl-7 pr-2 py-1.5 text-[12px] text-text-primary placeholder:text-text-muted',
              'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
            )}
          />
        </div>
        <button
          type="button"
          onClick={() => refresh.mutate()}
          disabled={refresh.isPending}
          aria-label="Refresh model list"
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            'border border-border-default bg-surface-tertiary text-text-muted',
            'hover:text-text-secondary hover:bg-surface-hover',
            'disabled:opacity-50 disabled:pointer-events-none',
            'transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          <RefreshCw
            size={12}
            strokeWidth={1.8}
            className={refresh.isPending ? 'animate-spin' : ''}
          />
        </button>
      </div>

      {/* Scrollable list */}
      <div
        className={cn(
          'rounded-lg border border-border-subtle bg-surface-tertiary',
          'h-72 overflow-y-auto',
        )}
      >
        {isLoading && (
          <div className="px-3 py-2 text-[12px] text-text-muted">Loading models…</div>
        )}
        {!isLoading && filtered.length === 0 && (
          <div className="px-3 py-4 text-center text-[12px] text-text-muted">
            No models match "{filter}"
          </div>
        )}
        {filtered.map((m) => {
          const active = m.id === selectedId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setModel.mutate(m.id)}
              className={cn(
                'flex w-full items-start gap-2 border-b border-border-subtle px-3 py-2 text-left last:border-b-0',
                'hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer',
                active && 'bg-accent-glow',
              )}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={cn(
                      'truncate text-[13px]',
                      active ? 'text-accent' : 'text-text-primary',
                    )}
                  >
                    {m.name}
                  </span>
                  {m.toolCall && (
                    <Wrench
                      size={10}
                      strokeWidth={1.8}
                      className="text-accent shrink-0"
                      aria-label="Tool calling"
                    />
                  )}
                </div>
                <div className="truncate text-[10px] font-mono text-text-muted">
                  {m.id}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono text-text-muted">
                  <span>ctx {formatContext(m.contextLength)}</span>
                  <span className="text-border-default">·</span>
                  <span>
                    in {formatCost(m.inputCostPer1M)} / out {formatCost(m.outputCostPer1M)}
                  </span>
                  {m.family && (
                    <>
                      <span className="text-border-default">·</span>
                      <span>{m.family}</span>
                    </>
                  )}
                </div>
              </div>
              {active && (
                <Check
                  size={14}
                  strokeWidth={1.8}
                  className="shrink-0 text-accent mt-0.5"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Custom model id */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          placeholder="Or enter a custom model id (provider/model)"
          value={customId}
          onChange={(e) => setCustomId(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSubmitCustom()}
          className={cn(
            'flex-1 rounded-lg border border-border-default bg-surface-tertiary',
            'px-2.5 py-1.5 text-[11px] font-mono text-text-primary placeholder:text-text-muted',
            'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
          )}
        />
        <button
          type="button"
          onClick={onSubmitCustom}
          disabled={!customId.trim() || setModel.isPending}
          className={cn(
            'shrink-0 rounded-lg border border-border-default bg-surface-tertiary px-3 py-1.5',
            'text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-hover',
            'disabled:opacity-50 disabled:pointer-events-none',
            'transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          Use
        </button>
      </div>
    </div>
  );
}
