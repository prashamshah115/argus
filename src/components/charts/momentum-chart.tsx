import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { RECHARTS_THEME } from '@/lib/constants';
import type { MomentumBar } from '@dataplat/sdk';

interface MomentumChartProps {
  data: MomentumBar[];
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

export function MomentumChart({ data, height }: MomentumChartProps) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
        <CartesianGrid
          stroke={RECHARTS_THEME.grid.stroke}
          strokeWidth={RECHARTS_THEME.grid.strokeWidth}
          vertical={false}
        />
        <XAxis
          dataKey="weekStart"
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: string) => v.slice(5)}
          interval="preserveStartEnd"
          minTickGap={30}
        />
        <YAxis
          tick={RECHARTS_THEME.axis.tick}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v: number) => `${v.toFixed(1)}%`}
          width={42}
        />
        <Tooltip
          contentStyle={tooltipStyle}
          labelStyle={{ color: RECHARTS_THEME.tooltip.label, marginBottom: 4 }}
          formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Return']}
          cursor={{ fill: 'rgba(255,255,255,0.03)' }}
        />
        <ReferenceLine y={0} stroke="#252a36" strokeWidth={1} />
        <Bar dataKey="returnPct" radius={[3, 3, 0, 0]}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.returnPct >= 0 ? '#10b981' : '#ef4444'}
              opacity={0.7}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
