import { ChatShell } from '@/components/chat/chat-shell';
import { useOpenSettings } from '@/contexts/settings-trigger-context';

export function ChatPage() {
  const onOpenSettings = useOpenSettings();
  return (
    <div className="h-full bg-surface-primary">
      <ChatShell variant="page" onOpenSettings={onOpenSettings} />
    </div>
  );
}
