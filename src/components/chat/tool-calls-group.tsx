import { useState } from 'react';
import { ChevronDown, ChevronRight, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChatMessage, ToolCall } from '@/types/agent';
import { ToolCallBubble } from './tool-call-bubble';
import { ChatChart, type ChatChartArgs } from './chat-chart';

interface ToolCallsGroupProps {
  toolCalls: ToolCall[];
  toolResults: Map<string, ChatMessage>;
  // Pre-amble text from assistant turns folded into this run.
  commentary?: string[];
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

function chartArgs(tc: ToolCall): ChatChartArgs | null {
  // Validate just enough so a malformed chart call doesn't crash the renderer.
  const a = tc.arguments;
  if (
    !a ||
    typeof a !== 'object' ||
    !Array.isArray((a as { data?: unknown }).data) ||
    typeof (a as { type?: unknown }).type !== 'string'
  ) {
    return null;
  }
  return a as unknown as ChatChartArgs;
}

export function ToolCallsGroup({
  toolCalls,
  toolResults,
  commentary,
}: ToolCallsGroupProps) {
  const [open, setOpen] = useState(false);

  // Split chart calls out — they render as their own visual cards under the
  // cluster instead of as collapsible tool rows.
  const chartCalls: ToolCall[] = [];
  const otherCalls: ToolCall[] = [];
  for (const tc of toolCalls) {
    if (tc.name === 'render_chart') chartCalls.push(tc);
    else otherCalls.push(tc);
  }

  const hasCommentary = !!commentary && commentary.length > 0;
  const hasOther = otherCalls.length > 0;
  const hasCharts = chartCalls.length > 0;

  if (!hasCommentary && !hasOther && !hasCharts) return null;

  // Single non-chart tool with no commentary or charts → render the bubble directly
  // (preserves the previous compact layout for the simple case).
  if (
    otherCalls.length === 1 &&
    !hasCommentary &&
    !hasCharts
  ) {
    const only = otherCalls[0]!;
    return <ToolCallBubble toolCall={only} result={toolResults.get(only.id)} />;
  }

  const { ok, errors, pending } = summarize(otherCalls, toolResults);
  const isRunning = pending > 0;
  const otherLabel =
    otherCalls.length === 0
      ? null
      : `${otherCalls.length} ${otherCalls.length === 1 ? 'tool call' : 'tool calls'}`;

  return (
    <div className="flex flex-col gap-2">
      {(hasCommentary || hasOther) && (
        <div
          className={cn(
            'overflow-hidden rounded-lg border bg-surface-tertiary transition-colors duration-[200ms]',
            isRunning ? 'border-accent/40' : 'border-border-subtle',
          )}
        >
          {hasCommentary && (
            <div className="space-y-1 border-b border-border-subtle bg-surface-secondary/40 px-3 py-2">
              {commentary!.map((line, i) => (
                <div
                  key={i}
                  className="flex items-start gap-1.5 text-[11px] italic leading-[1.4] text-text-muted"
                >
                  <span className="mt-1 inline-block h-1 w-1 shrink-0 rounded-full bg-text-muted" />
                  <span className="line-clamp-2 min-w-0 break-words">{line}</span>
                </div>
              ))}
            </div>
          )}
          {hasOther && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className={cn(
                'flex w-full items-center gap-2 px-3 py-2 text-left',
                'hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer',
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
              <span className="font-mono text-[11px] text-text-secondary">{otherLabel}</span>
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
          )}
          {open && hasOther && (
            <div className="border-t border-border-subtle p-2 space-y-1">
              {otherCalls.map((tc) => (
                <ToolCallBubble key={tc.id} toolCall={tc} result={toolResults.get(tc.id)} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Inline charts — full-width cards, one per render_chart call */}
      {chartCalls.map((tc) => {
        const args = chartArgs(tc);
        if (!args) return null;
        return <ChatChart key={tc.id} args={args} />;
      })}
    </div>
  );
}
