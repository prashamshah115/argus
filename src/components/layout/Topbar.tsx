import { Search, Wifi, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useConnectionStatus } from '@/hooks/use-connection-status';

interface TopbarProps {
  onCommandOpen?: () => void;
}

export function Topbar({ onCommandOpen }: TopbarProps) {
  const { connected } = useConnectionStatus();

  return (
    <header className="titlebar-drag flex items-center gap-3 bg-surface-secondary border-b border-border-subtle px-4 h-12">
      {/* macOS traffic light spacer */}
      <div className="w-[70px] shrink-0" />

      {/* Command palette trigger (not an input — opens ⌘K) */}
      <button
        onClick={onCommandOpen}
        className={cn(
          'titlebar-no-drag flex items-center gap-2 rounded-lg',
          'bg-surface-tertiary border border-border-default px-3 py-1.5',
          'text-text-muted text-[13px] cursor-pointer',
          'hover:border-accent hover:text-text-secondary transition-colors duration-[150ms]',
          'w-64',
        )}
      >
        <Search size={14} strokeWidth={1.8} />
        <span>Search ticker or company...</span>
        <kbd className="ml-auto font-mono text-[10px] text-text-muted bg-surface-hover px-1.5 py-0.5 rounded-sm">
          ⌘K
        </kbd>
      </button>

      <div className="flex-1" />

      {/* Connection status */}
      <div className="titlebar-no-drag flex items-center gap-1.5 text-[11px] font-mono">
        {connected === true && (
          <>
            <Wifi size={12} strokeWidth={1.8} className="text-positive" />
            <span className="text-positive">CONNECTED</span>
          </>
        )}
        {connected === false && (
          <>
            <WifiOff size={12} strokeWidth={1.8} className="text-negative" />
            <span className="text-negative">DISCONNECTED</span>
          </>
        )}
        {connected === null && (
          <span className="text-text-muted">...</span>
        )}
      </div>
    </header>
  );
}
