import { useMemo } from 'react';
import { CHART_THEME } from '@/lib/chart-theme';

interface SparklineProps {
  /** Array of numeric values (close prices, or raw numbers) */
  data: number[] | { close: number }[];
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Tiny inline SVG sparkline. No axes, no labels, no tooltips.
 * Color: green if last > first, red if down.
 */
export function Sparkline({ data, width = 64, height = 24, className }: SparklineProps) {
  const values = useMemo(
    () => data.map((d) => (typeof d === 'number' ? d : d.close)),
    [data],
  );

  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pad = 2;

  const points = values
    .map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (width - pad * 2);
      const y = pad + (1 - (v - min) / range) * (height - pad * 2);
      return `${x},${y}`;
    })
    .join(' ');

  const first = values[0]!;
  const last = values[values.length - 1]!;
  const color = last >= first ? CHART_THEME.semantic.positive : CHART_THEME.semantic.negative;

  const firstX = pad;
  const lastX = pad + ((values.length - 1) / (values.length - 1)) * (width - pad * 2);
  const areaPath = `M ${points.split(' ').join(' L ')} L ${lastX},${height} L ${firstX},${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
    >
      <path d={areaPath} fill={color} opacity={0.12} />
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
