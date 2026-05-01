import { useMemo, useState } from 'react';
import { ChevronRight, ChevronDown, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatMessage, ToolCall } from '@/types/agent';

interface ToolCallBubbleProps {
  toolCall: ToolCall;
  // The matching tool message (role === 'tool' with toolCallId === toolCall.id), if any.
  result?: ChatMessage;
}

interface ToolPayload {
  rows?: unknown[];
  rowCount?: number;
  elapsedMs?: number;
  truncated?: true;
  totalRows?: number;
  error?: string;
}

function summarizeArgs(args: Record<string, unknown>): string {
  if (Object.keys(args).length === 0) return '';
  const sql = args.sql;
  if (typeof sql === 'string') {
    const oneLine = sql.replace(/\s+/g, ' ').trim();
    return oneLine.length > 80 ? `${oneLine.slice(0, 80)}…` : oneLine;
  }
  return JSON.stringify(args);
}

export function ToolCallBubble({ toolCall, result }: ToolCallBubbleProps) {
  const [open, setOpen] = useState(false);

  const parsedResult = useMemo<ToolPayload | null>(() => {
    if (!result) return null;
    try {
      return JSON.parse(result.content) as ToolPayload;
    } catch {
      return null;
    }
  }, [result]);

  const status: 'pending' | 'error' | 'ok' = !result
    ? 'pending'
    : parsedResult?.error
      ? 'error'
      : 'ok';

  const summary = summarizeArgs(toolCall.arguments);

  return (
    <div className="my-1 rounded-lg border border-border-subtle bg-surface-tertiary">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex w-full items-center gap-2 px-3 py-2 text-left',
          'hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer rounded-lg',
        )}
      >
        {open ? (
          <ChevronDown size={12} strokeWidth={1.8} className="shrink-0 text-text-muted" />
        ) : (
          <ChevronRight size={12} strokeWidth={1.8} className="shrink-0 text-text-muted" />
        )}
        <Wrench size={12} strokeWidth={1.8} className="shrink-0 text-accent" />
        <span className="font-mono text-[11px] text-text-secondary">{toolCall.name}</span>
        {summary && (
          <span className="truncate font-mono text-[11px] text-text-muted">— {summary}</span>
        )}
        <span
          className={cn(
            'ml-auto font-mono text-[10px] uppercase tracking-[0.06em]',
            status === 'pending' && 'text-text-muted',
            status === 'ok' && 'text-positive',
            status === 'error' && 'text-negative',
          )}
        >
          {status === 'pending' ? 'running' : status}
        </span>
      </button>
      {open && (
        <div className="border-t border-border-subtle px-3 py-2 space-y-2">
          <div>
            <div className="text-[10px] uppercase tracking-[0.06em] text-text-muted mb-1">
              Arguments
            </div>
            <pre className="overflow-x-auto rounded-md bg-surface-primary p-2 font-mono text-[11px] text-text-secondary">
              {JSON.stringify(toolCall.arguments, null, 2)}
            </pre>
          </div>
          {parsedResult && (
            <div>
              <div className="text-[10px] uppercase tracking-[0.06em] text-text-muted mb-1 flex items-center gap-2">
                Result
                {parsedResult.rowCount !== undefined && (
                  <span className="font-mono text-text-secondary">
                    {parsedResult.rowCount} row{parsedResult.rowCount === 1 ? '' : 's'}
                  </span>
                )}
                {parsedResult.elapsedMs !== undefined && (
                  <span className="font-mono text-text-muted">
                    · {parsedResult.elapsedMs}ms
                  </span>
                )}
                {parsedResult.truncated && parsedResult.totalRows !== undefined && (
                  <span className="font-mono text-warning">
                    · truncated from {parsedResult.totalRows}
                  </span>
                )}
              </div>
              {parsedResult.error ? (
                <pre className="overflow-x-auto rounded-md bg-negative-dim p-2 font-mono text-[11px] text-negative">
                  {parsedResult.error}
                </pre>
              ) : (
                <pre className="max-h-64 overflow-auto rounded-md bg-surface-primary p-2 font-mono text-[11px] text-text-secondary">
                  {JSON.stringify(
                    parsedResult.rows ? parsedResult.rows.slice(0, 5) : parsedResult,
                    null,
                    2,
                  )}
                  {parsedResult.rows && parsedResult.rows.length > 5 && (
                    <div className="mt-2 text-text-muted">
                      … {parsedResult.rows.length - 5} more rows
                    </div>
                  )}
                </pre>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
