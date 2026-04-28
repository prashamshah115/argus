import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Card, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/data/empty-state';

interface ChartContainerProps {
  title?: string;
  titleColor?: string;
  height: number;
  isLoading?: boolean;
  isEmpty?: boolean;
  children: ReactNode;
  className?: string;
}

export function ChartContainer({
  title,
  titleColor,
  height,
  isLoading,
  isEmpty,
  children,
  className,
}: ChartContainerProps) {
  return (
    <Card className={cn('min-w-0', className)}>
      {title && (
        <CardTitle style={titleColor ? { color: titleColor } : undefined}>
          {title}
        </CardTitle>
      )}
      {isLoading ? (
        <Skeleton className="w-full rounded-lg" style={{ height }} />
      ) : isEmpty ? (
        <div style={{ height }} className="flex items-center justify-center">
          <EmptyState title="No data available" />
        </div>
      ) : (
        <div style={{ height }} className="w-full">
          {children}
        </div>
      )}
    </Card>
  );
}
