import { Trash2, Settings, X } from 'lucide-react';
import { useChatContext } from '@/contexts/chat-context';
import { useAgentSettings } from '@/hooks/use-agent-settings';
import { MessageList } from './message-list';
import { ChatInput } from './chat-input';
import { UsageFooter } from './usage-footer';
import { cn } from '@/lib/utils';

interface ChatShellProps {
  variant: 'dock' | 'page';
  onOpenSettings: () => void;
  onClose?: () => void;
}

export function ChatShell({ variant, onOpenSettings, onClose }: ChatShellProps) {
  const chat = useChatContext();
  const { data: settings } = useAgentSettings();

  const modelLabel = settings?.selectedModelId ?? 'Pick a model';
  const noKey = !(settings?.hasApiKey ?? false);

  return (
    <div
      className={cn(
        'flex h-full flex-col bg-surface-primary',
        variant === 'page' && 'border border-border-subtle rounded-xl overflow-hidden',
      )}
    >
      {/* Header */}
      <div
        className={cn(
          'flex items-center gap-2 border-b border-border-subtle bg-surface-secondary px-3',
          variant === 'dock' ? 'h-12' : 'h-12',
        )}
      >
        <span className="text-[10px] uppercase tracking-[0.08em] text-text-muted font-semibold">
          ASSISTANT
        </span>
        <span className="ml-2 truncate font-mono text-[11px] text-text-secondary">
          {modelLabel}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={chat.clear}
            aria-label="Clear conversation"
            disabled={chat.messages.length === 0}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md',
              'text-text-muted hover:text-text-secondary hover:bg-surface-hover',
              'disabled:opacity-30 disabled:pointer-events-none',
              'transition-colors duration-[120ms] cursor-pointer',
            )}
          >
            <Trash2 size={14} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md',
              'text-text-muted hover:text-text-secondary hover:bg-surface-hover',
              'transition-colors duration-[120ms] cursor-pointer',
            )}
          >
            <Settings size={14} strokeWidth={1.8} />
          </button>
          {variant === 'dock' && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-md',
                'text-text-muted hover:text-text-secondary hover:bg-surface-hover',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              <X size={14} strokeWidth={1.8} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      {noKey ? (
        <div className="flex-1 flex items-center justify-center px-6">
          <div className="max-w-sm text-center space-y-3">
            <div className="font-display text-[18px] text-text-primary">No API key set</div>
            <p className="text-[12px] text-text-secondary leading-[1.6]">
              Add a Together AI API key in Settings to start using the assistant.
            </p>
            <button
              type="button"
              onClick={onOpenSettings}
              className="rounded-md bg-accent px-3 py-1.5 text-[12px] text-white hover:bg-accent-dim transition-colors duration-[120ms] cursor-pointer"
            >
              Open Settings
            </button>
          </div>
        </div>
      ) : (
        <MessageList messages={chat.messages} streaming={chat.streaming} />
      )}

      {/* Input */}
      <ChatInput
        streaming={chat.streaming}
        disabled={noKey}
        onSend={chat.send}
        onCancel={chat.cancel}
      />

      {/* Footer */}
      <UsageFooter usage={chat.usage} />
    </div>
  );
}
