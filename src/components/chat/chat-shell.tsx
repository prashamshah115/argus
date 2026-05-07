import { X } from 'lucide-react';
import { useChatContext } from '@/contexts/chat-context';
import { useAgentSettings } from '@/hooks/use-agent-settings';
import { MessageList } from './message-list';
import { ChatInput } from './chat-input';
import { ChatBottomBar } from './chat-bottom-bar';
import { cn } from '@/lib/utils';

interface ChatShellProps {
  variant: 'dock' | 'page';
  onOpenSettings: () => void;
  onClose?: () => void;
}

export function ChatShell({ variant, onOpenSettings, onClose }: ChatShellProps) {
  const chat = useChatContext();
  const { data: settings } = useAgentSettings();

  const noKey = !(settings?.hasApiKey ?? false);

  return (
    <div className="relative flex h-full flex-col bg-surface-primary">
      {/* Floating close — top-right of the dock only. Lives outside the
          message scroll so it stays put as content scrolls. */}
      {variant === 'dock' && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close panel"
          title="Close panel"
          className={cn(
            'absolute right-2 top-2 z-10',
            'flex h-7 w-7 items-center justify-center rounded-md',
            'bg-surface-secondary/80 backdrop-blur-sm',
            'text-text-muted hover:bg-surface-hover hover:text-text-primary',
            'transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          <X size={13} strokeWidth={1.8} />
        </button>
      )}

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
              className={cn(
                'rounded-md bg-accent px-3 py-1.5 text-[12px] text-white',
                'hover:bg-accent-dim transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              Open Settings
            </button>
          </div>
        </div>
      ) : (
        <MessageList
          messages={chat.messages}
          streaming={chat.streaming}
          variant={variant}
        />
      )}

      {/* Input — transparent container so the page background shows through */}
      <ChatInput
        variant={variant}
        streaming={chat.streaming}
        disabled={noKey}
        onSend={chat.send}
        onCancel={chat.cancel}
      />

      {/* Compact bottom bar: click-to-swap model + clear/settings + usage */}
      <ChatBottomBar
        variant={variant}
        usage={chat.usage}
        canClear={chat.messages.length > 0}
        onClear={chat.clear}
        onOpenSettings={onOpenSettings}
      />
    </div>
  );
}
