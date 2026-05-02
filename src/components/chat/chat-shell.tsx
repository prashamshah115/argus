import { Trash2, Settings, X } from 'lucide-react';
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
    <div className="flex h-full flex-col bg-surface-primary">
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

      {/* Compact action / status row replaces the old top header + footer.
          Holds model name, clear, settings, close (dock only) + usage stats. */}
      <ChatBottomBar
        variant={variant}
        modelLabel={settings?.selectedModelId ?? null}
        usage={chat.usage}
        canClear={chat.messages.length > 0}
        onClear={chat.clear}
        onOpenSettings={onOpenSettings}
        onClose={variant === 'dock' ? onClose : undefined}
        clearIcon={<Trash2 size={12} strokeWidth={1.8} />}
        settingsIcon={<Settings size={12} strokeWidth={1.8} />}
        closeIcon={<X size={12} strokeWidth={1.8} />}
      />
    </div>
  );
}
