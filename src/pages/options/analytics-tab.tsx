import { formatLargeNumber } from '@dataplat/sdk';
import type { IVGauge, ATMIVPoint, PutCallRatioPoint, GEXPoint, TermStructurePoint, SkewPoint, OIWallPoint, IVSurfacePoint } from '@dataplat/sdk';
import { CHART_THEME } from '@/lib/chart-theme';
import { MetricCard } from '@/components/data/metric-card';
import { Section } from '@/components/layout/section';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { GEXChart } from '@/components/charts/gex-chart';

interface AnalyticsData {
  gauge: IVGauge | null;
  ivHistory: ATMIVPoint[];
  pcRatio: PutCallRatioPoint[];
  gex: GEXPoint[];
  termStructure: TermStructurePoint[];
  skew: SkewPoint[];
  oiWalls: OIWallPoint[];
  ivSurface: IVSurfacePoint[];
  hviv: { date: string; hv30: number; iv30: number }[];
  price?: number;
}

interface AnalyticsTabProps {
  data: AnalyticsData;
  underlying: string;
}

export function AnalyticsTab({ data, underlying }: AnalyticsTabProps) {
  const { gauge, ivHistory, pcRatio, gex, termStructure, skew, oiWalls, hviv, price } = data;

  const pcLatest = pcRatio.at(-1);
  const pcSentiment = pcLatest ? (pcLatest.ratio > 1 ? 'BEARISH' : pcLatest.ratio > 0.7 ? 'NEUTRAL' : 'BULLISH') : null;
  const netGEX = gex.length > 0 ? gex.reduce((s, g) => s + g.netGamma, 0) : null;

  return (
    <div className="overflow-y-auto p-4 flex flex-col gap-3">
      {/* Hero Metrics */}
      <div className="grid grid-cols-4 gap-1.5">
        {gauge ? (
          <MetricCard
            label="Implied Vol"
            value={`${(gauge.currentIV * 100).toFixed(1)}%`}
            subtitle={`${gauge.percentileRank.toFixed(0)}th percentile · 1Y`}
            accent={CHART_THEME.series[7]}
            size="lg"
          />
        ) : (
          <MetricCard label="Implied Vol" value="—" subtitle="Data unavailable" />
        )}
        {gauge ? (
          <MetricCard
            label="1Y Range"
            value={`${(gauge.min1Y * 100).toFixed(1)}% — ${(gauge.max1Y * 100).toFixed(1)}%`}
            subtitle={`Avg ${(gauge.avg1Y * 100).toFixed(1)}%`}
          />
        ) : (
          <MetricCard label="1Y Range" value="—" subtitle="Data unavailable" />
        )}
        {pcLatest ? (
          <MetricCard
            label="Put/Call"
            value={pcLatest.ratio.toFixed(2)}
            subtitle={pcSentiment ?? ''}
          />
        ) : (
          <MetricCard label="Put/Call" value="—" subtitle="Data unavailable" />
        )}
        <MetricCard
          label="Net GEX"
          value={netGEX != null ? formatLargeNumber(netGEX) : '—'}
          subtitle={gex.length > 0 ? `${gex.length} strikes` : 'Data unavailable'}
        />
      </div>

      {/* IV History + Term Structure */}
      <Section columns={2}>
        <ChartContainer title="ATM IMPLIED VOLATILITY · 1 YEAR" titleColor={CHART_THEME.series[7]} height={220}>
          <LineChart
            data={ivHistory.map((d) => ({ date: d.date, iv: d.iv * 100 }))}
            series={[{ dataKey: 'iv', label: 'IV', color: CHART_THEME.series[7] }]}
            xKey="date"
            height={220}
            showArea
            yTickFormatter={(v) => `${v.toFixed(0)}%`}
          />
        </ChartContainer>
        <ChartContainer title="IV TERM STRUCTURE" titleColor={CHART_THEME.series[6]} height={220}>
          <LineChart
            data={termStructure.map((d) => ({ dte: `${d.dte}d`, iv: d.iv * 100 }))}
            series={[{ dataKey: 'iv', label: 'IV', color: CHART_THEME.series[6] }]}
            xKey="dte"
            height={220}
            xTickFormatter={(v) => v}
          />
        </ChartContainer>
      </Section>

      {/* Skew + GEX */}
      <Section columns={2}>
        <ChartContainer title="VOLATILITY SKEW · 25Δ · 6M" height={220}>
          <LineChart
            data={skew.map((d) => ({ date: d.date, put: d.putIV25d * 100, call: d.callIV25d * 100 }))}
            series={[
              { dataKey: 'put', label: '25Δ Put', color: CHART_THEME.semantic.negative },
              { dataKey: 'call', label: '25Δ Call', color: CHART_THEME.semantic.positive },
            ]}
            xKey="date"
            height={220}
            showLegend
          />
        </ChartContainer>
        <ChartContainer title="GAMMA EXPOSURE" titleColor={CHART_THEME.semantic.positive} height={220}>
          <GEXChart data={gex} currentPrice={price} height={220} />
        </ChartContainer>
      </Section>

      {/* OI Walls + HV vs IV */}
      <Section columns={2}>
        <ChartContainer title="OPEN INTEREST WALLS" height={220}>
          <BarChart
            data={oiWalls
              .filter((d) => price ? d.strike >= price * 0.9 && d.strike <= price * 1.1 : true)
              .map((d) => ({ strike: d.strike.toString(), callOI: d.callOI, putOI: d.putOI }))}
            dataKey="callOI"
            xKey="strike"
            height={220}
            series={[
              { dataKey: 'callOI', label: 'Call OI', color: CHART_THEME.semantic.positive },
              { dataKey: 'putOI', label: 'Put OI', color: CHART_THEME.semantic.momentumDown },
            ]}
            showLegend
          />
        </ChartContainer>
        {hviv.length > 0 ? (
          <ChartContainer title="HV vs IV · 30D" titleColor={CHART_THEME.series[1]} height={220}>
            <LineChart
              data={hviv.map((d) => ({ date: d.date, iv: d.iv30, hv: d.hv30 }))}
              series={[
                { dataKey: 'iv', label: 'IV', color: CHART_THEME.series[1] },
                { dataKey: 'hv', label: 'HV', color: CHART_THEME.series[5] },
              ]}
              xKey="date"
              height={220}
              showLegend
            />
          </ChartContainer>
        ) : (
          <ChartContainer title="HV vs IV · 30D" height={220}>
            <div className="flex items-center justify-center h-full text-[12px] text-text-muted">Data unavailable</div>
          </ChartContainer>
        )}
      </Section>

      {/* P/C Ratio */}
      <Section columns={2}>
        <ChartContainer title="PUT/CALL RATIO · 90D" height={220}>
          <BarChart
            data={pcRatio.map((d) => ({ date: d.date.slice(5), ratio: d.ratio }))}
            dataKey="ratio"
            xKey="date"
            height={220}
            thresholds={{ high: 1.0, low: 0.7 }}
            referenceLine={1.0}
            color={CHART_THEME.series[5]}
          />
        </ChartContainer>
      </Section>
    </div>
  );
}
