import type { ReactNode } from 'react';
import { Trash2, Settings } from 'lucide-react';
import type { Usage } from '@/types/agent';
import { useAgentSettings } from '@/hooks/use-agent-settings';
import { useModels } from '@/hooks/use-models-catalog';
import { cn } from '@/lib/utils';
import { QuickModelPicker } from './quick-model-picker';

interface ChatBottomBarProps {
  variant: 'dock' | 'page';
  usage: Usage;
  canClear: boolean;
  onClear: () => void;
  onOpenSettings: () => void;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatCost(usd: number): string {
  if (!usd) return '—';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}

interface IconButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}

function IconButton({ label, onClick, disabled = false, children }: IconButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-6 w-6 items-center justify-center rounded-md',
        'text-text-muted hover:text-text-secondary hover:bg-surface-hover',
        'disabled:opacity-30 disabled:pointer-events-none',
        'transition-colors duration-[120ms] cursor-pointer',
      )}
    >
      {children}
    </button>
  );
}

/**
 * Resolve a color class for the context-utilization ratio.
 * Green-ish at low usage, amber when getting full, red when near max.
 */
function utilizationColor(ratio: number): string {
  if (ratio >= 0.95) return 'text-negative';
  if (ratio >= 0.8) return 'text-warning';
  return 'text-text-secondary';
}

export function ChatBottomBar({
  variant,
  usage,
  canClear,
  onClear,
  onOpenSettings,
}: ChatBottomBarProps) {
  const { data: settings } = useAgentSettings();
  const { data: models } = useModels();

  const selectedId = settings?.selectedModelId ?? null;
  const activeModel = selectedId ? models?.find((m) => m.id === selectedId) : undefined;
  const contextLimit = activeModel?.contextLength ?? 0;

  const haveUsage = usage.totalTokens > 0;
  const ctxUsed = usage.contextTokens;
  const ratio = contextLimit > 0 ? ctxUsed / contextLimit : 0;
  const ctxColor = utilizationColor(ratio);

  return (
    <div
      className={cn(
        'mx-auto flex w-full items-center gap-1.5 text-[10px]',
        variant === 'page' ? 'max-w-3xl px-6 pb-3' : 'px-3 pb-2',
      )}
    >
      {/* Click-to-swap model chip */}
      <div className="min-w-0 flex-shrink">
        <QuickModelPicker />
      </div>

      {/* Action icons */}
      <div className="flex items-center gap-0.5 shrink-0">
        <IconButton label="Clear conversation" onClick={onClear} disabled={!canClear}>
          <Trash2 size={12} strokeWidth={1.8} />
        </IconButton>
        <IconButton label="Settings" onClick={onOpenSettings}>
          <Settings size={12} strokeWidth={1.8} />
        </IconButton>
      </div>

      {/* Right: usage stats + context window utilization */}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-text-muted">
        {contextLimit > 0 && (
          <>
            <span title={`Context utilization · ${(ratio * 100).toFixed(1)}%`}>
              <span className={ctxColor}>{ctxUsed > 0 ? formatTokens(ctxUsed) : '0'}</span>
              <span className="text-border-default"> / </span>
              <span className="text-text-secondary">{formatTokens(contextLimit)}</span>
            </span>
            <span className="text-border-default">·</span>
          </>
        )}
        {haveUsage ? (
          <>
            <span>
              <span className="text-text-secondary">
                {formatTokens(usage.completionTokens)}
              </span>{' '}
              out
            </span>
            <span className="text-border-default">·</span>
            <span className="text-text-secondary">
              {formatCost(usage.estimatedCostUsd)}
            </span>
          </>
        ) : (
          <span className="text-text-muted">—</span>
        )}
      </div>
    </div>
  );
}
