import { useState } from 'react';
import { ChevronDown, ChevronRight, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatMessage, ToolCall } from '@/types/agent';
import { ToolCallBubble } from './tool-call-bubble';

interface ToolCallsGroupProps {
  toolCalls: ToolCall[];
  toolResults: Map<string, ChatMessage>;
}

interface Counts {
  ok: number;
  errors: number;
  pending: number;
}

function summarize(toolCalls: ToolCall[], toolResults: Map<string, ChatMessage>): Counts {
  let ok = 0;
  let errors = 0;
  let pending = 0;
  for (const tc of toolCalls) {
    const result = toolResults.get(tc.id);
    if (!result) {
      pending++;
      continue;
    }
    try {
      const parsed = JSON.parse(result.content) as { error?: string };
      if (parsed?.error) errors++;
      else ok++;
    } catch {
      ok++;
    }
  }
  return { ok, errors, pending };
}

/**
 * Wraps an assistant message's tool calls in a single collapsible group.
 * When there's only one tool call, renders it directly to avoid an
 * unnecessary wrapper layer.
 */
export function ToolCallsGroup({ toolCalls, toolResults }: ToolCallsGroupProps) {
  const [open, setOpen] = useState(false);

  if (toolCalls.length === 0) return null;

  if (toolCalls.length === 1) {
    const only = toolCalls[0]!;
    return <ToolCallBubble toolCall={only} result={toolResults.get(only.id)} />;
  }

  const { ok, errors, pending } = summarize(toolCalls, toolResults);

  const isRunning = pending > 0;

  return (
    <div
      className={cn(
        'my-1 rounded-lg border bg-surface-tertiary transition-colors duration-[200ms]',
        isRunning ? 'border-accent/40' : 'border-border-subtle',
      )}
    >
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
        <Wrench
          size={12}
          strokeWidth={1.8}
          className={cn(
            'shrink-0',
            isRunning ? 'text-accent animate-pulse' : 'text-accent',
          )}
        />
        <span className="font-mono text-[11px] text-text-secondary">
          {toolCalls.length} tool calls
        </span>
        <div className="ml-auto flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.06em]">
          {pending > 0 && (
            <span className="flex items-center gap-1 text-accent">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse shadow-[0_0_6px_var(--color-accent)]" />
              {pending} running
            </span>
          )}
          {ok > 0 && <span className="text-positive">{ok} ok</span>}
          {errors > 0 && <span className="text-negative">{errors} err</span>}
        </div>
      </button>
      {open && (
        <div className="border-t border-border-subtle p-2 space-y-1">
          {toolCalls.map((tc) => (
            <ToolCallBubble key={tc.id} toolCall={tc} result={toolResults.get(tc.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
