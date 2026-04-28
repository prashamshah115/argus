import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SectionProps {
  title?: string;
  titleColor?: string;
  columns?: 1 | 2 | 3 | 'auto';
  gap?: 'tight' | 'standard';
  children: ReactNode;
  className?: string;
}

const gridCols = {
  1: '',
  2: 'grid grid-cols-1 md:grid-cols-2',
  3: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  auto: 'grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))]',
} as const;

export function Section({
  title,
  titleColor,
  columns = 1,
  gap = 'standard',
  children,
  className,
}: SectionProps) {
  const gapClass = gap === 'tight' ? 'gap-2' : 'gap-3';

  return (
    <div className={cn('', className)}>
      {title && (
        <div
          className="text-[11px] font-semibold uppercase tracking-[0.08em] text-text-muted mb-2.5"
          style={titleColor ? { color: titleColor } : undefined}
        >
          {title}
        </div>
      )}
      <div className={cn(columns === 1 ? '' : gridCols[columns], gapClass)}>
        {children}
      </div>
    </div>
  );
}
