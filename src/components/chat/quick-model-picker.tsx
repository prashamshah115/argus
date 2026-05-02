import { useMemo, useState } from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { Check, ChevronDown, Search, Wrench } from 'lucide-react';
import { useAgentSettings, useSetModel } from '@/hooks/use-agent-settings';
import { useModels } from '@/hooks/use-models-catalog';
import { cn } from '@/lib/utils';
import { getModelColor } from '@/lib/model-family';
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
 * Compact in-chat model swap. Renders as a tiny clickable chip that pops up a
 * scrollable list of Together models — no need to open Settings to switch.
 */
export function QuickModelPicker() {
  const { data: settings } = useAgentSettings();
  const { data: models, isLoading } = useModels();
  const setModel = useSetModel();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');

  const selectedId = settings?.selectedModelId;
  const selected = useMemo(
    () => (selectedId ? models?.find((m) => m.id === selectedId) : undefined),
    [models, selectedId],
  );

  const triggerLabel = selected?.name ?? selectedId ?? 'pick a model';
  const triggerColor = getModelColor(selected?.family || selectedId || '');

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

  const onSelect = (id: string) => {
    setModel.mutate(id, {
      onSuccess: () => {
        setOpen(false);
        setFilter('');
      },
    });
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          type="button"
          aria-label="Change model"
          title="Change model"
          className={cn(
            'group flex min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5',
            'text-[10px] text-text-muted',
            'hover:bg-surface-hover hover:text-text-secondary',
            'transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          <span
            className="inline-block h-1.5 w-1.5 shrink-0 rounded-full shadow-[0_0_6px_currentColor]"
            style={{ backgroundColor: triggerColor, color: triggerColor }}
            aria-hidden="true"
          />
          <span className="truncate font-mono">{triggerLabel}</span>
          <ChevronDown
            size={10}
            strokeWidth={1.8}
            className="shrink-0 opacity-50 group-hover:opacity-100"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          side="top"
          sideOffset={6}
          className={cn(
            'z-50 w-[360px] max-w-[90vw] rounded-xl border border-border-default bg-surface-secondary',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
            'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
            'overflow-hidden',
          )}
        >
          {/* Filter input */}
          <div className="border-b border-border-subtle p-2">
            <div className="relative">
              <Search
                size={11}
                strokeWidth={1.8}
                className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                placeholder="Filter models…"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                autoFocus
                className={cn(
                  'w-full rounded-md border border-border-default bg-surface-tertiary',
                  'pl-7 pr-2 py-1.5 text-[12px] text-text-primary placeholder:text-text-muted',
                  'focus:outline-none focus:ring-1 focus:ring-accent/30 focus:border-accent',
                )}
              />
            </div>
          </div>

          {/* Scrollable list */}
          <div className="max-h-[280px] overflow-y-auto">
            {isLoading && (
              <div className="px-3 py-2 text-[12px] text-text-muted">Loading…</div>
            )}
            {!isLoading && filtered.length === 0 && (
              <div className="px-3 py-3 text-center text-[12px] text-text-muted">
                No matches
              </div>
            )}
            {filtered.map((m) => {
              const active = m.id === selectedId;
              const color = getModelColor(m.family || m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelect(m.id)}
                  className={cn(
                    'flex w-full items-start gap-2.5 border-b border-border-subtle px-3 py-2 text-left last:border-b-0',
                    'hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer',
                    active && 'bg-accent-glow',
                  )}
                >
                  <span
                    className="mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 8px ${color}66`,
                    }}
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          'truncate text-[12px]',
                          active ? 'text-accent font-semibold' : 'text-text-primary',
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
                    <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-mono text-text-muted">
                      <span>ctx {formatContext(m.contextLength)}</span>
                      <span className="text-border-default">·</span>
                      <span>
                        in {formatCost(m.inputCostPer1M)} / out {formatCost(m.outputCostPer1M)}
                      </span>
                    </div>
                  </div>
                  {active && (
                    <Check
                      size={12}
                      strokeWidth={1.8}
                      className="shrink-0 text-accent mt-0.5"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
