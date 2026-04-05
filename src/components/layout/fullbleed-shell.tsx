import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FullbleedShellProps {
  toolbar: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Full-bleed page layout: sticky toolbar + edge-to-edge content.
 * Used by Ticker (chart tab) and Options.
 * No padding — content fills all available space.
 */
export function FullbleedShell({ toolbar, children, className }: FullbleedShellProps) {
  return (
    <div className={cn('flex flex-col h-full overflow-hidden', className)}>
      <div className="shrink-0 flex items-center gap-3 bg-surface-secondary border-b border-border-subtle px-4 py-2">
        {toolbar}
      </div>
      <div className="flex-1 min-h-0 overflow-auto">
        {children}
      </div>
    </div>
  );
}
