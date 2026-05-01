import { useEffect, useMemo, useRef } from 'react';
import { MessageBubble } from './message-bubble';
import { ToolCallsGroup } from './tool-calls-group';
import { cn } from '@/lib/utils';
import type { ChatMessage, ToolCall } from '@/types/agent';

interface MessageListProps {
  messages: ChatMessage[];
  streaming: boolean;
  variant?: 'dock' | 'page';
}

type RenderItem =
  | { kind: 'message'; message: ChatMessage; isLast: boolean }
  | { kind: 'tool_run'; toolCalls: ToolCall[]; key: string };

/**
 * Group consecutive empty-content assistant messages whose only payload is
 * tool calls into a single visual cluster. The model often fires one tool per
 * iteration; without grouping the chat fills with N separate bubbles.
 */
function buildRenderItems(visible: ChatMessage[]): RenderItem[] {
  const out: RenderItem[] = [];
  let buffer: ToolCall[] = [];
  let bufferKey = '';

  const flush = () => {
    if (buffer.length === 0) return;
    out.push({ kind: 'tool_run', toolCalls: buffer, key: `tools_${bufferKey}` });
    buffer = [];
    bufferKey = '';
  };

  for (let i = 0; i < visible.length; i++) {
    const m = visible[i]!;
    const isToolOnly =
      m.role === 'assistant' &&
      m.content.trim() === '' &&
      (m.toolCalls?.length ?? 0) > 0;

    if (isToolOnly) {
      if (buffer.length === 0) bufferKey = m.id;
      for (const tc of m.toolCalls!) buffer.push(tc);
      continue;
    }

    flush();
    out.push({ kind: 'message', message: m, isLast: i === visible.length - 1 });
  }

  flush();
  return out;
}

export function MessageList({ messages, streaming, variant = 'dock' }: MessageListProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  // Map tool result messages by their toolCallId so child bubbles can show them.
  const toolResults = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    for (const m of messages) {
      if (m.role === 'tool' && m.toolCallId) {
        map.set(m.toolCallId, m);
      }
    }
    return map;
  }, [messages]);

  // Auto-scroll to bottom on new content.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

  // Render only user + assistant messages directly; tool-result rows are paired
  // into the bubbles that emitted them.
  const visible = useMemo(
    () => messages.filter((m) => m.role === 'user' || m.role === 'assistant'),
    [messages],
  );

  const items = useMemo(() => buildRenderItems(visible), [visible]);

  return (
    <div ref={ref} className="flex-1 overflow-y-auto">
      <div
        className={cn(
          'mx-auto flex flex-col',
          variant === 'page' ? 'max-w-3xl px-6 py-6 gap-4' : 'px-3 py-4 gap-3',
        )}
      >
        {visible.length === 0 && (
          <div
            className={cn(
              'flex items-center justify-center text-center',
              variant === 'page' ? 'min-h-[60vh]' : 'min-h-[40vh]',
            )}
          >
            <div className="max-w-sm space-y-2">
              <div className="font-display text-[18px] text-text-primary">Ask anything</div>
              <p className="text-[12px] text-text-secondary leading-[1.6]">
                The agent can query ClickHouse for prices, financials, options, macro, and more.
                It knows the page you're on.
              </p>
            </div>
          </div>
        )}

        {items.map((item) => {
          if (item.kind === 'tool_run') {
            return (
              <ToolCallsGroup
                key={item.key}
                toolCalls={item.toolCalls}
                toolResults={toolResults}
              />
            );
          }
          return (
            <MessageBubble
              key={item.message.id}
              message={item.message}
              toolResults={toolResults}
              streaming={streaming && item.isLast && item.message.role === 'assistant'}
            />
          );
        })}
      </div>
    </div>
  );
}
