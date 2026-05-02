import type { ReactNode } from 'react';
import type { Usage } from '@/types/agent';
import { cn } from '@/lib/utils';

interface ChatBottomBarProps {
  variant: 'dock' | 'page';
  modelLabel: string | null;
  usage: Usage;
  canClear: boolean;
  onClear: () => void;
  onOpenSettings: () => void;
  onClose?: () => void;
  clearIcon: ReactNode;
  settingsIcon: ReactNode;
  closeIcon: ReactNode;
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
  modelLabel,
  usage,
  canClear,
  onClear,
  onOpenSettings,
  onClose,
  clearIcon,
  settingsIcon,
  closeIcon,
}: ChatBottomBarProps) {
  const haveUsage = usage.totalTokens > 0;

  return (
    <div
      className={cn(
        'mx-auto flex w-full items-center gap-2 text-[10px]',
        variant === 'page' ? 'max-w-3xl px-6 pb-3' : 'px-3 pb-2',
      )}
    >
      {/* Left: model id (truncated) */}
      <span className="font-mono text-text-muted truncate min-w-0 flex-shrink">
        {modelLabel ?? 'no model selected'}
      </span>

      {/* Action icons */}
      <div className="flex items-center gap-0.5 shrink-0">
        <IconButton label="Clear conversation" onClick={onClear} disabled={!canClear}>
          {clearIcon}
        </IconButton>
        <IconButton label="Settings" onClick={onOpenSettings}>
          {settingsIcon}
        </IconButton>
        {onClose && (
          <IconButton label="Close panel" onClick={onClose}>
            {closeIcon}
          </IconButton>
        )}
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
            <span>
              <span className="text-text-secondary">{formatCost(usage.estimatedCostUsd)}</span>
            </span>
          </>
        ) : (
          <span className="text-text-muted">—</span>
        )}
      </div>
    </div>
  );
}
