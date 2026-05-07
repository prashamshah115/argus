import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { LogOut, User as UserIcon } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';

function initialFor(email: string | undefined): string {
  if (!email) return '?';
  const ch = email.trim()[0];
  return ch ? ch.toUpperCase() : '?';
}

export function UserMenu() {
  const { user, signOut } = useAuth();

  const email = user?.email ?? '';
  const initial = initialFor(email);

  return (
    <DropdownMenu.Root>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              aria-label="Account menu"
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-md',
                'border border-transparent text-text-secondary',
                'hover:bg-surface-hover hover:border-border-default',
                'data-[state=open]:bg-surface-hover data-[state=open]:border-border-default',
                'transition-colors duration-[120ms] cursor-pointer',
              )}
            >
              <span
                aria-hidden
                className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-glow text-[12px] font-semibold text-accent"
              >
                {initial}
              </span>
            </button>
          </DropdownMenu.Trigger>
        </TooltipTrigger>
        <TooltipContent side="right">
          <span>Account</span>
        </TooltipContent>
      </Tooltip>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="right"
          align="end"
          sideOffset={10}
          className={cn(
            'min-w-[220px] rounded-xl border border-border-default bg-surface-secondary p-1.5',
            'shadow-lg shadow-black/40',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          )}
        >
          {/* Account header */}
          <div className="px-2.5 pt-2 pb-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-glow text-[12px] font-semibold text-accent">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-[0.06em] text-text-muted">
                  Signed in as
                </div>
                <div className="truncate text-[13px] font-medium text-text-primary">
                  {email || 'Unknown'}
                </div>
              </div>
            </div>
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border-subtle" />

          <DropdownMenu.Item
            className={cn(
              'group flex items-center gap-2 rounded-md px-2.5 py-1.5',
              'text-[13px] text-text-secondary outline-none cursor-pointer',
              'data-[highlighted]:bg-surface-hover data-[highlighted]:text-text-primary',
            )}
            onSelect={(event) => {
              event.preventDefault();
              void signOut();
            }}
          >
            <LogOut className="h-4 w-4" strokeWidth={1.8} />
            <span>Sign out</span>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

// Re-exported only for any consumer that wants the icon when the menu is collapsed.
export { UserIcon };
