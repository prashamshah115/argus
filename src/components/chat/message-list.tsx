import { useEffect, useMemo, useRef } from 'react';
import { MessageBubble } from './message-bubble';
import type { ChatMessage } from '@/types/agent';

interface MessageListProps {
  messages: ChatMessage[];
  streaming: boolean;
}

export function MessageList({ messages, streaming }: MessageListProps) {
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

  // We render only user + assistant messages directly; tool results are surfaced via the
  // bubble pairing above.
  const visible = messages.filter((m) => m.role === 'user' || m.role === 'assistant');

  if (visible.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-sm text-center space-y-2">
          <div className="font-display text-[18px] text-text-primary">Ask anything</div>
          <p className="text-[12px] text-text-secondary leading-[1.6]">
            The agent can query ClickHouse for prices, financials, options, macro, and more.
            It knows the page you're on.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={ref} className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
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
  );
}
