import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface HeatCellProps {
  value: number;
  max: number;
  color: string;
  className?: string;
  children: ReactNode;
}

/**
 * Table cell with background intensity proportional to value/max.
 * Opacity scales from 0 to 0.35.
 */
export function HeatCell({ value, max, color, className, children }: HeatCellProps) {
  const intensity = max > 0 ? Math.min(value / max, 1) * 0.35 : 0;

  return (
    <td
      className={cn('px-2 py-1 font-mono text-[13px] text-text-secondary', className)}
      style={intensity > 0.01 ? { background: `color-mix(in srgb, ${color} ${Math.round(intensity * 100)}%, transparent)` } : undefined}
    >
      {children}
    </td>
  );
}

/** Map a percent change to the 7-stop heatmap background color */
export function heatColor(pct: number): string {
  if (pct <= -5) return 'var(--color-heat-neg-strong)';
  if (pct <= -3) return 'var(--color-heat-neg)';
  if (pct <= -1) return 'var(--color-heat-neg-light)';
  if (pct < 1) return 'var(--color-heat-neutral)';
  if (pct < 3) return 'var(--color-heat-pos-light)';
  if (pct < 5) return 'var(--color-heat-pos)';
  return 'var(--color-heat-pos-strong)';
}
