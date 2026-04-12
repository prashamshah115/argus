import { cn } from '@/lib/utils';
import { ChangeBadge } from './change-badge';
import { Sparkline } from '../charts/sparkline';

interface MetricCardProps {
  label: string;
  value: string;
  change?: number;
  trend?: number[];
  subtitle?: string;
  accent?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export function MetricCard({
  label,
  value,
  change,
  trend,
  subtitle,
  accent,
  size = 'md',
  className,
}: MetricCardProps) {
  const valueSize = {
    sm: 'text-[16px]',
    md: 'text-[20px]',
    lg: 'text-[28px]',
  }[size];

  return (
    <div
      className={cn(
        'rounded-lg border border-border-subtle bg-surface-secondary p-3 hover:border-border-default transition-colors duration-200',
        className,
      )}
    >
      <div
        className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted mb-1.5"
        style={accent ? { color: accent } : undefined}
      >
        {label}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className={cn('font-mono font-semibold text-text-primary leading-none', valueSize)}>
            {value}
          </span>
          {change != null && <ChangeBadge value={change} />}
        </div>
        {trend && trend.length >= 2 && (
          <Sparkline data={trend} width={60} height={24} />
        )}
      </div>
      {subtitle && (
        <div className="mt-1 font-mono text-[11px] text-text-muted">{subtitle}</div>
      )}
    </div>
  );
}
