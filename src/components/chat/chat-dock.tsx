import { useChatContext } from '@/contexts/chat-context';
import { ChatShell } from './chat-shell';
import { cn } from '@/lib/utils';

interface ChatDockProps {
  onOpenSettings: () => void;
}

export function ChatDock({ onOpenSettings }: ChatDockProps) {
  const { panelOpen, closePanel } = useChatContext();

  return (
    <aside
      aria-hidden={!panelOpen}
      className={cn(
        'fixed inset-y-0 right-0 z-30 w-[420px] max-w-[90vw]',
        'border-l border-border-subtle bg-surface-primary',
        'transition-transform duration-200 ease-out',
        panelOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none',
      )}
    >
      <ChatShell variant="dock" onOpenSettings={onOpenSettings} onClose={closePanel} />
    </aside>
  );
}
