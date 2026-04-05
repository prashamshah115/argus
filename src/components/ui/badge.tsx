import { type HTMLAttributes } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center font-mono text-[11px] font-semibold rounded-sm px-1.5 py-0.5',
  {
    variants: {
      variant: {
        default: 'bg-accent-glow text-accent',
        positive: 'bg-positive-dim text-positive',
        negative: 'bg-negative-dim text-negative',
        warning: 'bg-warning/12 text-warning',
        muted: 'bg-surface-tertiary text-text-muted',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

interface BadgeProps
  extends HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
