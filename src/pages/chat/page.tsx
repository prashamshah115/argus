import { ChatShell } from '@/components/chat/chat-shell';
import { useOpenSettings } from '@/contexts/settings-trigger-context';

export function ChatPage() {
  const onOpenSettings = useOpenSettings();
  return (
    <div className="h-full flex justify-center bg-surface-primary p-4">
      <div className="flex h-full w-full max-w-[760px] flex-col">
        <ChatShell variant="page" onOpenSettings={onOpenSettings} />
      </div>
    </div>
  );
}
