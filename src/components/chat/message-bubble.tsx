import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import type { ChatMessage } from '@/types/agent';
import { ToolCallBubble } from './tool-call-bubble';

interface MessageBubbleProps {
  message: ChatMessage;
  // For assistant messages with tool calls, the matching tool result messages from the conversation.
  toolResults?: Map<string, ChatMessage>;
  streaming?: boolean;
}

export function MessageBubble({ message, toolResults, streaming = false }: MessageBubbleProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-xl bg-surface-tertiary px-3 py-2 text-[13px] text-text-primary whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  // assistant
  const hasContent = message.content.length > 0;
  const hasTools = (message.toolCalls?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-1.5">
      {hasContent && (
        <div
          className={cn(
            'prose-chat text-[13px] text-text-primary leading-[1.55]',
            'whitespace-pre-wrap',
          )}
        >
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => <p className="my-1.5 first:mt-0 last:mb-0">{children}</p>,
              code: ({ children, ...props }) => {
                const inline = !('className' in props && (props.className ?? '').includes('language-'));
                if (inline) {
                  return (
                    <code className="rounded-sm bg-surface-hover px-1 py-0.5 font-mono text-[12px] text-accent">
                      {children}
                    </code>
                  );
                }
                return (
                  <code className="block whitespace-pre overflow-x-auto rounded-md bg-surface-hover p-2 font-mono text-[11px] text-text-secondary">
                    {children}
                  </code>
                );
              },
              pre: ({ children }) => <pre className="my-2 overflow-x-auto">{children}</pre>,
              ul: ({ children }) => <ul className="my-1.5 ml-4 list-disc space-y-0.5">{children}</ul>,
              ol: ({ children }) => <ol className="my-1.5 ml-4 list-decimal space-y-0.5">{children}</ol>,
              a: ({ children, href }) => (
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline"
                >
                  {children}
                </a>
              ),
              table: ({ children }) => (
                <div className="my-2 overflow-x-auto">
                  <table className="border-collapse text-[11px] font-mono">{children}</table>
                </div>
              ),
              th: ({ children }) => (
                <th className="border border-border-subtle px-2 py-1 text-left text-text-muted font-semibold">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="border border-border-subtle px-2 py-1 text-text-secondary">{children}</td>
              ),
              h1: ({ children }) => <h1 className="my-2 text-[15px] font-semibold">{children}</h1>,
              h2: ({ children }) => <h2 className="my-2 text-[14px] font-semibold">{children}</h2>,
              h3: ({ children }) => <h3 className="my-2 text-[13px] font-semibold">{children}</h3>,
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
      )}
      {!hasContent && !hasTools && streaming && (
        <div className="flex items-center gap-1 text-text-muted text-[13px]">
          <span className="inline-block h-1 w-1 rounded-full bg-text-muted animate-pulse" />
          <span className="inline-block h-1 w-1 rounded-full bg-text-muted animate-pulse [animation-delay:120ms]" />
          <span className="inline-block h-1 w-1 rounded-full bg-text-muted animate-pulse [animation-delay:240ms]" />
        </div>
      )}
      {hasTools && (
        <div className="flex flex-col gap-1">
          {message.toolCalls!.map((tc) => (
            <ToolCallBubble key={tc.id} toolCall={tc} result={toolResults?.get(tc.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
