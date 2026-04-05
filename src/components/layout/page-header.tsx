import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PageHeaderProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  children?: ReactNode; // Right slot (controls, tabs, etc.)
  className?: string;
}

export function PageHeader({ icon, title, subtitle, children, className }: PageHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between gap-4', className)}>
      <div className="flex items-center gap-3">
        {icon && <span className="text-text-muted">{icon}</span>}
        <h1 className="font-display text-[22px] font-semibold text-text-primary">
          {title}
        </h1>
        {subtitle && (
          <>
            <span className="text-text-muted">·</span>
            <span className="font-mono text-[13px] text-text-muted">{subtitle}</span>
          </>
        )}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}
