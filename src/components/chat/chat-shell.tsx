import { useState } from 'react';
import { X, History, MessageSquarePlus } from 'lucide-react';
import { useChatContext } from '@/contexts/chat-context';
import { useAgentSettings } from '@/hooks/use-agent-settings';
import { MessageList } from './message-list';
import { ChatInput } from './chat-input';
import { ChatBottomBar } from './chat-bottom-bar';
import { ChatSessionList } from './chat-session-list';
import { cn } from '@/lib/utils';

interface ChatShellProps {
  variant: 'dock' | 'page';
  onOpenSettings: () => void;
  onClose?: () => void;
}

export function ChatShell({ variant, onOpenSettings, onClose }: ChatShellProps) {
  const chat = useChatContext();
  const { data: settings } = useAgentSettings();
  const [sessionListOpen, setSessionListOpen] = useState(false);

  const noKey = !(settings?.hasApiKey ?? false);

  return (
    <div className="relative flex h-full flex-col bg-surface-primary">
      {/* Top toolbar */}
      <div className="flex shrink-0 items-center gap-1 border-b border-border-subtle px-2 py-1.5">
        {/* History toggle */}
        <button
          type="button"
          onClick={() => setSessionListOpen((v) => !v)}
          aria-label={sessionListOpen ? 'Hide chat history' : 'Show chat history'}
          title={sessionListOpen ? 'Hide history' : 'History'}
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-md',
            'transition-colors duration-[120ms] cursor-pointer',
            sessionListOpen
              ? 'bg-surface-hover text-accent'
              : 'text-text-muted hover:bg-surface-hover hover:text-text-primary',
          )}
        >
          <History size={13} strokeWidth={1.8} />
        </button>

        {/* New chat */}
        <button
          type="button"
          onClick={() => {
            setSessionListOpen(false);
            chat.newSession();
          }}
          aria-label="New chat"
          title="New chat"
          className={cn(
            'flex h-7 w-7 items-center justify-center rounded-md',
            'text-text-muted hover:bg-surface-hover hover:text-accent',
            'transition-colors duration-[120ms] cursor-pointer',
          )}
        >
          <MessageSquarePlus size={13} strokeWidth={1.8} />
        </button>

        {/* Spacer */}
        <div className="flex-1" />

        {/* Close — dock only */}
        {variant === 'dock' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            title="Close panel"
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-md',
              'text-text-muted hover:bg-surface-hover hover:text-text-primary',
              'transition-colors duration-[120ms] cursor-pointer',
            )}
          >
            <X size={13} strokeWidth={1.8} />
          </button>
        )}
      </div>

      {/* Session list — slides over the message area */}
      {sessionListOpen && (
        <div className="absolute inset-x-0 top-[40px] z-20 h-[calc(100%-40px)] overflow-hidden border-b border-border-subtle bg-surface-primary">
          <ChatSessionList
            className="h-full"
            onAfterAction={() => setSessionListOpen(false)}
          />
        </div>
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

      {/* Input */}
      <ChatInput
        variant={variant}
        streaming={chat.streaming}
        disabled={noKey}
        onSend={(text) => {
          setSessionListOpen(false);
          chat.send(text);
        }}
        onCancel={chat.cancel}
      />

      {/* Bottom bar */}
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
