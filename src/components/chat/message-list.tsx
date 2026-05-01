import { useEffect, useMemo, useRef } from 'react';
import { MessageBubble } from './message-bubble';
import { cn } from '@/lib/utils';
import type { ChatMessage } from '@/types/agent';

interface MessageListProps {
  messages: ChatMessage[];
  streaming: boolean;
  variant?: 'dock' | 'page';
}

export function MessageList({ messages, streaming, variant = 'dock' }: MessageListProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  // Map tool result messages by their toolCallId so MessageBubble can show them inline.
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

  // Render only user + assistant messages directly; tool results pair to bubbles.
  const visible = messages.filter((m) => m.role === 'user' || m.role === 'assistant');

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

        {visible.map((m, i) => {
          const isLast = i === visible.length - 1;
          return (
            <MessageBubble
              key={m.id}
              message={m}
              toolResults={toolResults}
              streaming={streaming && isLast && m.role === 'assistant'}
            />
          );
        })}
      </div>
    </div>
  );
}
