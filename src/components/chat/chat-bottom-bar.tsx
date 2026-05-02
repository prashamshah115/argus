import type { ReactNode } from 'react';
import { Trash2, Settings } from 'lucide-react';
import type { Usage } from '@/types/agent';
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

export function ChatBottomBar({
  variant,
  usage,
  canClear,
  onClear,
  onOpenSettings,
}: ChatBottomBarProps) {
  const haveUsage = usage.totalTokens > 0;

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

      {/* Action icons (no close — that's now in the top-right of the panel) */}
      <div className="flex items-center gap-0.5 shrink-0">
        <IconButton label="Clear conversation" onClick={onClear} disabled={!canClear}>
          <Trash2 size={12} strokeWidth={1.8} />
        </IconButton>
        <IconButton label="Settings" onClick={onOpenSettings}>
          <Settings size={12} strokeWidth={1.8} />
        </IconButton>
      </div>

      {/* Right: usage stats */}
      <div className="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-text-muted">
        {haveUsage ? (
          <>
            <span>
              <span className="text-text-secondary">{formatTokens(usage.promptTokens)}</span> in
            </span>
            <span className="text-border-default">·</span>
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
