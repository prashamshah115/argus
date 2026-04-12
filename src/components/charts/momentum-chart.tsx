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
import { CHART_THEME } from '@/lib/chart-theme';
import type { MomentumBar } from '@dataplat/sdk';

interface MomentumChartProps {
  data: MomentumBar[];
  height: number;
}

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
          dataKey="date"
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
          contentStyle={CHART_THEME.tooltip.contentStyle}
          labelStyle={CHART_THEME.tooltip.labelStyle}
          formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Return']}
          cursor={CHART_THEME.cursor.momentum}
        />
        <ReferenceLine y={0} stroke="#252a36" strokeWidth={1} />
        <Bar dataKey="returnPct" radius={[3, 3, 0, 0]}>
          {data.map((entry, i) => (
            <Cell
              key={i}
              fill={entry.returnPct >= 0 ? CHART_THEME.semantic.momentumUp : CHART_THEME.semantic.momentumDown}
              opacity={0.7}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
