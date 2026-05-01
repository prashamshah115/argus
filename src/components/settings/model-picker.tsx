import { useMemo, useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { ChevronDown, Check, Wrench } from 'lucide-react';
import { useAgentSettings, useSetModel } from '@/hooks/use-agent-settings';
import { useModels } from '@/hooks/use-models-catalog';
import { cn } from '@/lib/utils';
import type { ModelEntry } from '@/types/agent';

function formatContext(n: number): string {
  if (!n) return '—';
  if (n >= 1000) return `${Math.round(n / 1000)}k`;
  return String(n);
}

function formatCost(n: number): string {
  if (!n) return '—';
  if (n < 1) return `$${n.toFixed(2)}`;
  return `$${n.toFixed(2)}`;
}

export function ModelPicker() {
  const { data: settings } = useAgentSettings();
  const { data: models, isLoading } = useModels();
  const setModel = useSetModel();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');
  const [customId, setCustomId] = useState('');

  const selectedId = settings?.selectedModelId;

  const filtered = useMemo<ModelEntry[]>(() => {
    if (!models) return [];
    const q = filter.trim().toLowerCase();
    if (!q) return models;
    return models.filter(
      (m) => m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
    );
  }, [models, filter]);

  const selectedModel = useMemo(
    () => (selectedId ? models?.find((m) => m.id === selectedId) : undefined),
    [models, selectedId],
  );

  const onSelect = (id: string) => {
    setModel.mutate(id, {
      onSuccess: () => {
        setOpen(false);
        setFilter('');
      },
    });
  };

  const onSubmitCustom = () => {
    const id = customId.trim();
    if (!id) return;
    setModel.mutate(id, {
      onSuccess: () => {
        setOpen(false);
        setCustomId('');
      },
    });
  };

  const triggerLabel = selectedModel?.name ?? selectedId ?? 'Pick a model';

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          className={cn(
            'flex w-full items-center justify-between gap-2 rounded-lg border border-border-default bg-surface-tertiary',
            'px-3 py-2 text-left text-[12px] text-text-primary',
            'hover:border-accent/50 transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          <div className="flex flex-col min-w-0">
            <span className="truncate">{triggerLabel}</span>
            {selectedId && (
              <span className="text-[10px] font-mono text-text-muted truncate">{selectedId}</span>
            )}
          </div>
          <ChevronDown size={14} strokeWidth={1.8} className="shrink-0 text-text-muted" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className={cn(
            'z-50 w-[440px] max-w-[90vw] rounded-xl border border-border-default bg-surface-secondary',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="border-b border-border-subtle p-2">
            <input
              type="search"
              placeholder="Filter models…"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              autoFocus
              className={cn(
                'w-full rounded-md border border-border-default bg-surface-tertiary px-2.5 py-1.5',
                'text-[12px] text-text-primary placeholder:text-text-muted',
                'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
              )}
            />
          </div>

          <div className="max-h-[320px] overflow-y-auto py-1">
            {isLoading && (
              <div className="px-3 py-2 text-[12px] text-text-muted">Loading models…</div>
            )}
            {!isLoading && filtered.length === 0 && (
              <div className="px-3 py-2 text-[12px] text-text-muted">No matches</div>
            )}
            {filtered.map((m) => {
              const active = m.id === selectedId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelect(m.id)}
                  className={cn(
                    'flex w-full items-start gap-2 px-3 py-2 text-left',
                    'hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer',
                    active && 'bg-surface-hover',
                  )}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[13px] text-text-primary">{m.name}</span>
                      {m.toolCall && (
                        <Wrench
                          size={11}
                          strokeWidth={1.8}
                          className="text-accent shrink-0"
                          aria-label="Tool calling"
                        />
                      )}
                    </div>
                    <div className="truncate text-[11px] font-mono text-text-muted">{m.id}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-mono text-text-muted">
                      <span>ctx {formatContext(m.contextLength)}</span>
                      <span className="text-border-default">·</span>
                      <span>
                        in {formatCost(m.inputCostPer1M)} / out {formatCost(m.outputCostPer1M)}
                      </span>
                    </div>
                  </div>
                  {active && <Check size={14} strokeWidth={1.8} className="shrink-0 text-accent mt-0.5" />}
                </button>
              );
            })}
          </div>

          <div className="border-t border-border-subtle p-2 flex items-center gap-2">
            <input
              type="text"
              placeholder="Custom model id (e.g. provider/model)"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onSubmitCustom()}
              className={cn(
                'flex-1 rounded-md border border-border-default bg-surface-tertiary px-2 py-1',
                'text-[11px] font-mono text-text-primary placeholder:text-text-muted',
                'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
              )}
            />
            <button
              type="button"
              onClick={onSubmitCustom}
              disabled={!customId.trim()}
              className={cn(
                'shrink-0 rounded-md border border-border-default bg-surface-tertiary px-2 py-1',
                'text-[11px] text-text-secondary hover:text-text-primary hover:bg-surface-hover',
                'disabled:opacity-50 disabled:pointer-events-none',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              Use
            </button>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
