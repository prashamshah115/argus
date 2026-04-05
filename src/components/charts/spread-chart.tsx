import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { RECHARTS_THEME } from '@/lib/constants';
import type { TreasuryYield } from '@dataplat/sdk';

interface SpreadChartProps {
  data: TreasuryYield[];
  height: number;
}

const tooltipStyle = {
  backgroundColor: '#1e2230',
  border: '1px solid #353b4a',
  borderRadius: '8px',
  fontSize: '12px',
  fontFamily: "'JetBrains Mono', monospace",
  color: '#e8eaf0',
  padding: '8px 12px',
  boxShadow: 'none',
};

export function SpreadChart({ data, height }: SpreadChartProps) {
  const spreads = data
    .filter((d) => d.yield10Year != null && d.yield2Year != null)
    .map((d) => ({
      date: d.date,
      spread: d.yield10Year! - d.yield2Year!,
    }));

  if (spreads.length < 2) return null;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={spreads} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <defs>
          <linearGradient id="spreadPos" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="spreadNeg" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#ef4444" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid
          stroke={RECHARTS_THEME.grid.stroke}
          strokeWidth={RECHARTS_THEME.grid.strokeWidth}
          vertical={false}
        />
        <XAxis
          dataKey="date"
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: string) => v.slice(0, 7)}
          interval="preserveStartEnd"
          minTickGap={60}
        />
        <YAxis
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) => `${v}%`}
          width={42}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: RECHARTS_THEME.tooltip.label, marginBottom: 4 }}
          formatter={(value) => [`${Number(value).toFixed(3)}%`, '2s10s Spread']}
          cursor={{ stroke: '#5b8cff', strokeWidth: 1, strokeDasharray: '4 3' }}
        />
        <ReferenceLine y={0} stroke="#ef4444" strokeWidth={1} strokeDasharray="4 3" opacity={0.5} />
        <Area
          type="monotone"
          dataKey="spread"
          stroke="#8b90a0"
          strokeWidth={1.5}
          fill="url(#spreadPos)"
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
