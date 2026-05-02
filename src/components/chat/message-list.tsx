import { useEffect, useMemo, useRef } from 'react';
import { TrendingUp, Activity, Globe, Layers, BarChart3 } from 'lucide-react';
import { MessageBubble } from './message-bubble';
import { ToolCallsGroup } from './tool-calls-group';
import { useChatContext } from '@/contexts/chat-context';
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

interface Suggestion {
  text: string;
  icon: React.ReactNode;
  color: string;
}

const SUGGESTIONS: Suggestion[] = [
  {
    text: 'Show me top SPY put/call ratio days this week',
    icon: <Activity size={13} strokeWidth={1.8} />,
    color: 'text-chart-2', // purple
  },
  {
    text: 'Which tickers hit 52-week highs today?',
    icon: <TrendingUp size={13} strokeWidth={1.8} />,
    color: 'text-chart-3', // emerald
  },
  {
    text: 'Plot the 10y Treasury yield over the last 6 months',
    icon: <Globe size={13} strokeWidth={1.8} />,
    color: 'text-chart-7', // cyan
  },
  {
    text: 'How does NVDA IV compare to its 90-day realized vol?',
    icon: <Layers size={13} strokeWidth={1.8} />,
    color: 'text-chart-4', // amber
  },
  {
    text: 'Which sectors led performance this week?',
    icon: <BarChart3 size={13} strokeWidth={1.8} />,
    color: 'text-chart-8', // pink
  },
];

interface EmptyStateProps {
  variant: 'dock' | 'page';
  onPick: (text: string) => void;
}

function EmptyState({ variant, onPick }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex items-center justify-center text-center',
        variant === 'page' ? 'min-h-[60vh]' : 'min-h-[40vh]',
      )}
    >
      <div className="w-full max-w-md space-y-5">
        <div className="space-y-1.5">
          <div className="font-display text-[20px] text-text-primary">Ask anything</div>
          <p className="text-[12px] text-text-secondary leading-[1.6]">
            Live ClickHouse access. Knows the page you're on.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.text}
              type="button"
              onClick={() => onPick(s.text)}
              className={cn(
                'group flex items-center gap-2.5 rounded-lg border border-border-subtle bg-surface-secondary',
                'px-3 py-2 text-left',
                'hover:border-border-default hover:bg-surface-tertiary',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              <span className={cn('shrink-0', s.color)}>{s.icon}</span>
              <span className="text-[12px] text-text-secondary group-hover:text-text-primary">
                {s.text}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MessageList({ messages, streaming, variant = 'dock' }: MessageListProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const { send } = useChatContext();

  const toolResults = useMemo(() => {
    const map = new Map<string, ChatMessage>();
    for (const m of messages) {
      if (m.role === 'tool' && m.toolCallId) {
        map.set(m.toolCallId, m);
      }
    }
    return map;
  }, [messages]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, streaming]);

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
        {visible.length === 0 && <EmptyState variant={variant} onPick={send} />}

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
