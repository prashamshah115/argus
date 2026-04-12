import type { ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({ icon, title, description, onRetry, className }: ErrorStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-12 px-6 text-center', className)}>
      <div className="mb-3 text-negative">
        {icon ?? <AlertTriangle size={28} strokeWidth={1.8} />}
      </div>
      <div className="text-[14px] font-medium text-text-primary mb-1">{title}</div>
      {description && (
        <div className="text-[13px] text-text-muted max-w-xs">{description}</div>
      )}
      {onRetry && (
        <Button variant="ghost" size="sm" className="mt-4 gap-1.5" onClick={onRetry}>
          <RefreshCw size={13} strokeWidth={1.8} />
          Try again
        </Button>
      )}
    </div>
  );
}
