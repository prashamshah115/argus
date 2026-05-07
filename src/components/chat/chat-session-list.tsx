import { useState } from 'react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreHorizontal, PenLine, Trash2, Plus } from 'lucide-react';
import {
  useChatSessions,
  useDeleteChatSession,
  useRenameChatSession,
} from '@/hooks/use-chat-history';
import { useChatContext } from '@/contexts/chat-context';
import { cn } from '@/lib/utils';
import type { SessionSummary } from '@/hooks/use-chat-history';

// ---------------------------------------------------------------------------
// Relative time formatter (no dependency on date-fns needed)
// ---------------------------------------------------------------------------

function formatRelative(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diffMs = now - then;
  const diffMin = Math.floor(diffMs / 60_000);
  const diffHr = Math.floor(diffMs / 3_600_000);
  const diffDay = Math.floor(diffMs / 86_400_000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  if (diffHr < 24) return `${diffHr}h ago`;
  if (diffDay < 7) return `${diffDay}d ago`;

  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(isoString),
  );
}

// ---------------------------------------------------------------------------
// Rename modal (inline editing)
// ---------------------------------------------------------------------------

interface RenameInputProps {
  sessionId: string;
  currentTitle: string | null;
  onDone: () => void;
}

function RenameInput({ sessionId, currentTitle, onDone }: RenameInputProps) {
  const [value, setValue] = useState(currentTitle ?? '');
  const rename = useRenameChatSession();

  const commit = () => {
    const trimmed = value.trim();
    if (trimmed && trimmed !== currentTitle) {
      rename.mutate({ sessionId, title: trimmed });
    }
    onDone();
  };

  return (
    <input
      autoFocus
      className={cn(
        'w-full rounded-md bg-surface-tertiary px-2 py-1',
        'text-[12px] text-text-primary border border-accent outline-none',
        'focus:ring-1 focus:ring-accent/30',
      )}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit();
        if (e.key === 'Escape') onDone();
      }}
      onBlur={commit}
    />
  );
}

// ---------------------------------------------------------------------------
// Single session row
// ---------------------------------------------------------------------------

interface SessionRowProps {
  session: SessionSummary;
  isActive: boolean;
  onSelect: () => void;
}

function SessionRow({ session, isActive, onSelect }: SessionRowProps) {
  const [renaming, setRenaming] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const deleteSession = useDeleteChatSession();

  const displayTitle = session.title ?? 'New chat';

  return (
    <div
      className={cn(
        'group relative flex items-center gap-2 rounded-lg px-2.5 py-2',
        'cursor-pointer transition-colors duration-[120ms]',
        isActive
          ? 'border-l-2 border-l-accent bg-surface-hover pl-[10px]'
          : 'border-l-2 border-l-transparent hover:bg-surface-hover/50 pl-[10px]',
      )}
      onClick={() => {
        if (!renaming) onSelect();
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (!renaming) onSelect();
        }
      }}
      aria-current={isActive ? 'page' : undefined}
    >
      {/* Title + time */}
      <div className="min-w-0 flex-1">
        {renaming ? (
          <RenameInput
            sessionId={session.id}
            currentTitle={session.title}
            onDone={() => setRenaming(false)}
          />
        ) : (
          <>
            <div
              className={cn(
                'truncate text-[12px] font-medium leading-snug',
                isActive ? 'text-text-primary' : 'text-text-secondary',
              )}
            >
              {displayTitle}
            </div>
            <div className="mt-0.5 text-[11px] text-text-muted">
              {formatRelative(session.updated_at)}
            </div>
          </>
        )}
      </div>

      {/* Three-dot menu — visible on hover or menu open */}
      {!renaming && (
        <DropdownMenu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label="Session options"
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                'text-text-muted transition-colors duration-[120ms]',
                'hover:bg-surface-hover hover:text-text-primary',
                'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/30',
                menuOpen
                  ? 'opacity-100 text-text-primary'
                  : 'opacity-0 group-hover:opacity-100',
              )}
            >
              <MoreHorizontal size={14} strokeWidth={1.8} />
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="right"
              align="start"
              sideOffset={6}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'min-w-[160px] rounded-xl border border-border-default bg-surface-secondary p-1.5',
                'shadow-lg shadow-black/40',
                'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
                'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
                'z-50',
              )}
            >
              <DropdownMenu.Item
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5',
                  'text-[12px] text-text-secondary outline-none',
                  'data-[highlighted]:bg-surface-hover data-[highlighted]:text-text-primary',
                )}
                onSelect={() => {
                  setMenuOpen(false);
                  setRenaming(true);
                }}
              >
                <PenLine size={13} strokeWidth={1.8} />
                <span>Rename</span>
              </DropdownMenu.Item>

              <DropdownMenu.Separator className="my-1 h-px bg-border-subtle" />

              <DropdownMenu.Item
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5',
                  'text-[12px] text-negative outline-none',
                  'data-[highlighted]:bg-negative-dim data-[highlighted]:text-negative',
                )}
                onSelect={() => {
                  deleteSession.mutate(session.id);
                }}
              >
                <Trash2 size={13} strokeWidth={1.8} />
                <span>Delete</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface ChatSessionListProps {
  className?: string;
  /**
   * Called after the user selects a session, creates a new one, or otherwise
   * triggers an action that should return them to the active chat. The chat
   * shell uses this to dismiss the session-list overlay.
   */
  onAfterAction?: () => void;
}

export function ChatSessionList({ className, onAfterAction }: ChatSessionListProps) {
  const { data: sessions, isLoading } = useChatSessions();
  const { currentSessionId, switchSession, newSession } = useChatContext();

  const handleSwitch = (id: string) => {
    switchSession(id);
    onAfterAction?.();
  };

  const handleNew = () => {
    newSession();
    onAfterAction?.();
  };

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Header row */}
      <div className="flex items-center justify-between px-3 pb-1.5 pt-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted">
          Chats
        </span>
        <button
          type="button"
          onClick={handleNew}
          aria-label="New chat"
          title="New chat"
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-md',
            'text-text-muted hover:bg-surface-hover hover:text-accent',
            'transition-colors duration-[120ms] cursor-pointer',
            'focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent/30',
          )}
        >
          <Plus size={14} strokeWidth={1.8} />
        </button>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto px-1.5">
        {isLoading && (
          <div className="space-y-1.5 px-2 py-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded-lg bg-surface-hover/30 animate-pulse" />
            ))}
          </div>
        )}

        {!isLoading && (!sessions || sessions.length === 0) && (
          <div className="px-3 py-4 text-center text-[11px] text-text-muted">
            No chats yet. Start one below.
          </div>
        )}

        {!isLoading && sessions && sessions.length > 0 && (
          <div className="space-y-0.5 py-1">
            {sessions.map((session) => (
              <SessionRow
                key={session.id}
                session={session}
                isActive={session.id === currentSessionId}
                onSelect={() => handleSwitch(session.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
