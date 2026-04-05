import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageShellProps {
  header?: ReactNode;
  stickyHeader?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Standard page layout: optional sticky header, page header, scrollable sections.
 * Used by Dashboard, Screener, Macro, Compare, Signals.
 */
export function PageShell({ header, stickyHeader, children, className }: PageShellProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden">
      {stickyHeader && (
        <div className="shrink-0 px-6 pt-5 pb-0 bg-surface-primary z-10">
          {stickyHeader}
        </div>
      )}
      <div className={cn('flex-1 overflow-y-auto px-6 py-5', className)}>
        {header && <div className="mb-6">{header}</div>}
        <div className="flex flex-col gap-8">
          {children}
        </div>
      </div>
    </div>
  );
}
