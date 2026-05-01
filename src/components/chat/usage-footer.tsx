import type { Usage } from '@/types/agent';

function formatTokens(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

function formatCost(usd: number): string {
  if (!usd) return '—';
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}

export function UsageFooter({ usage }: { usage: Usage }) {
  const empty = usage.totalTokens === 0;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-surface-secondary px-3 py-1.5">
      <span className="text-[10px] uppercase tracking-[0.06em] text-text-muted">SESSION</span>
      <div className="flex items-center gap-2 font-mono text-[10px] text-text-muted">
        {empty ? (
          <span>—</span>
        ) : (
          <>
            <span>
              prompt <span className="text-text-secondary">{formatTokens(usage.promptTokens)}</span>
            </span>
            <span className="text-border-default">·</span>
            <span>
              completion{' '}
              <span className="text-text-secondary">{formatTokens(usage.completionTokens)}</span>
            </span>
            <span className="text-border-default">·</span>
            <span>
              est{' '}
              <span className="text-text-secondary">{formatCost(usage.estimatedCostUsd)}</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
}
