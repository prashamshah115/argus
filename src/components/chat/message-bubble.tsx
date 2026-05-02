import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';
import type { ChatMessage } from '@/types/agent';
import { ToolCallsGroup } from './tool-calls-group';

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
        <div className="max-w-[85%] rounded-xl bg-accent-glow border border-accent/20 px-3.5 py-2 text-[13px] text-text-primary whitespace-pre-wrap">
          {message.content}
        </div>
      </div>
    );
  }

  // assistant
  const hasContent = message.content.length > 0;
  const hasTools = (message.toolCalls?.length ?? 0) > 0;

  return (
    <div className="flex min-w-0 flex-col gap-2">
      {hasContent && (
        <div className="min-w-0 text-[13px] text-text-secondary leading-[1.65]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              p: ({ children }) => (
                <p className="my-2 first:mt-0 last:mb-0">{children}</p>
              ),
              strong: ({ children }) => (
                <strong className="font-semibold text-text-primary">{children}</strong>
              ),
              em: ({ children }) => (
                <em className="italic text-text-primary/90">{children}</em>
              ),
              code: ({ children, ...props }) => {
                const inline = !(
                  'className' in props && (props.className ?? '').includes('language-')
                );
                if (inline) {
                  return (
                    <code className="rounded-sm bg-surface-hover px-1 py-0.5 font-mono text-[12px] text-accent break-words">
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
              pre: ({ children }) => (
                <pre className="my-3 max-w-full overflow-x-auto">{children}</pre>
              ),
              ul: ({ children }) => (
                <ul className="my-2 ml-5 list-disc space-y-1 marker:text-text-muted">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="my-2 ml-5 list-decimal space-y-1 marker:text-text-muted">
                  {children}
                </ol>
              ),
              li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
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
              blockquote: ({ children }) => (
                <blockquote className="my-2 border-l-2 border-border-default pl-3 text-text-muted italic">
                  {children}
                </blockquote>
              ),
              hr: () => <hr className="my-4 border-border-subtle" />,
              table: ({ children }) => (
                <div className="my-3 overflow-x-auto rounded-lg border border-border-subtle">
                  <table
                    className={cn(
                      'w-full border-collapse text-[11px] font-mono',
                      // zebra striping on body rows; header row gets its own bg
                      '[&_thead]:bg-surface-tertiary',
                      '[&_tbody_tr:nth-child(even)]:bg-surface-secondary/40',
                    )}
                  >
                    {children}
                  </table>
                </div>
              ),
              thead: ({ children }) => <thead>{children}</thead>,
              tbody: ({ children }) => <tbody>{children}</tbody>,
              tr: ({ children }) => (
                <tr className="border-b border-border-subtle last:border-b-0">{children}</tr>
              ),
              th: ({ children }) => (
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-[0.06em] text-text-muted whitespace-nowrap">
                  {children}
                </th>
              ),
              td: ({ children }) => (
                <td className="px-3 py-2 text-text-primary whitespace-nowrap">{children}</td>
              ),
              h1: ({ children }) => (
                <h1 className="mt-5 mb-2 text-[16px] font-semibold text-text-primary first:mt-0">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="mt-5 mb-2 text-[14px] font-semibold text-text-primary first:mt-0">
                  {children}
                </h2>
              ),
              h3: ({ children }) => (
                <h3 className="mt-4 mb-1.5 text-[13px] font-semibold text-text-primary first:mt-0">
                  {children}
                </h3>
              ),
              h4: ({ children }) => (
                <h4 className="mt-3 mb-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-text-muted first:mt-0">
                  {children}
                </h4>
              ),
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
      )}
      {!hasContent && !hasTools && streaming && (
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-chart-1 animate-pulse shadow-[0_0_6px_var(--color-chart-1)]" />
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-chart-2 animate-pulse shadow-[0_0_6px_var(--color-chart-2)] [animation-delay:150ms]" />
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-chart-3 animate-pulse shadow-[0_0_6px_var(--color-chart-3)] [animation-delay:300ms]" />
        </div>
      )}
      {hasTools && (
        <ToolCallsGroup
          toolCalls={message.toolCalls!}
          toolResults={toolResults ?? new Map()}
        />
      )}
    </div>
  );
}
