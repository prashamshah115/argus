import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-[120ms] ease cursor-pointer disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-1 focus-visible:outline-accent focus-visible:outline-offset-2',
  {
    variants: {
      variant: {
        default:
          'bg-surface-tertiary border border-border-default text-text-secondary hover:bg-surface-hover hover:text-text-primary',
        primary:
          'bg-accent border-none text-white hover:bg-accent-dim',
        ghost:
          'bg-transparent border-none text-text-muted hover:bg-surface-hover hover:text-text-secondary',
        destructive:
          'bg-negative-dim border border-negative/20 text-negative hover:bg-negative/20',
      },
      size: {
        sm: 'h-7 px-2 text-[11px] rounded-md',
        md: 'h-8 px-3 text-[12px] rounded-lg',
        lg: 'h-9 px-4 text-[13px] rounded-lg',
        icon: 'h-8 w-8 rounded-md',
        'icon-sm': 'h-7 w-7 rounded-md',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  },
);

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
