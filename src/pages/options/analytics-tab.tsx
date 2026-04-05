import { formatLargeNumber } from '@dataplat/sdk';
import type { IVGauge, ATMIVPoint, PutCallRatioPoint, GEXPoint, TermStructurePoint, SkewPoint, OIWallPoint, IVSurfacePoint } from '@dataplat/sdk';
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
    <div className="overflow-y-auto p-4 flex flex-col gap-6">
      {/* Hero Metrics */}
      <div className="grid grid-cols-4 gap-2">
        {gauge && (
          <MetricCard
            label="Implied Vol"
            value={`${(gauge.currentIV * 100).toFixed(1)}%`}
            subtitle={`${gauge.percentileRank.toFixed(0)}th percentile · 1Y`}
            accent="#e879f9"
            size="lg"
          />
        )}
        {gauge && (
          <MetricCard
            label="1Y Range"
            value={`${(gauge.min1Y * 100).toFixed(1)}% — ${(gauge.max1Y * 100).toFixed(1)}%`}
            subtitle={`Avg ${(gauge.avg1Y * 100).toFixed(1)}%`}
          />
        )}
        {pcLatest && (
          <MetricCard
            label="Put/Call"
            value={pcLatest.ratio.toFixed(2)}
            subtitle={pcSentiment ?? ''}
          />
        )}
        <MetricCard
          label="Net GEX"
          value={netGEX != null ? formatLargeNumber(netGEX) : '—'}
          subtitle={`${gex.length} strikes`}
        />
      </div>

      {/* IV History */}
      <ChartContainer title="ATM IMPLIED VOLATILITY · 1 YEAR" titleColor="#e879f9" height={260}>
        <LineChart
          data={ivHistory.map((d) => ({ date: d.date, iv: d.iv * 100 }))}
          series={[{ dataKey: 'iv', label: 'IV', color: '#e879f9' }]}
          xKey="date"
          height={260}
          showArea
          yTickFormatter={(v) => `${v.toFixed(0)}%`}
        />
      </ChartContainer>

      {/* Term Structure + Skew */}
      <Section columns={2}>
        <ChartContainer title="IV TERM STRUCTURE" titleColor="#38bdf8" height={220}>
          <LineChart
            data={termStructure.map((d) => ({ dte: `${d.dte}d`, iv: d.iv * 100 }))}
            series={[{ dataKey: 'iv', label: 'IV', color: '#38bdf8' }]}
            xKey="dte"
            height={220}
            xTickFormatter={(v) => v}
          />
        </ChartContainer>
        <ChartContainer title="VOLATILITY SKEW · 25Δ · 6M" height={220}>
          <LineChart
            data={skew.map((d) => ({ date: d.date, put: d.putIV25d * 100, call: d.callIV25d * 100 }))}
            series={[
              { dataKey: 'put', label: '25Δ Put', color: '#f87171' },
              { dataKey: 'call', label: '25Δ Call', color: '#34d399' },
            ]}
            xKey="date"
            height={220}
            showLegend
          />
        </ChartContainer>
      </Section>

      {/* GEX + OI Walls */}
      <Section columns={2}>
        <ChartContainer title="GAMMA EXPOSURE" titleColor="#34d399" height={260}>
          <GEXChart data={gex} currentPrice={price} height={260} />
        </ChartContainer>
        <ChartContainer title="OPEN INTEREST WALLS" height={260}>
          <BarChart
            data={oiWalls
              .filter((d) => price ? d.strike >= price * 0.9 && d.strike <= price * 1.1 : true)
              .map((d) => ({ strike: d.strike.toString(), callOI: d.callOI, putOI: d.putOI }))}
            dataKey="callOI"
            xKey="strike"
            height={260}
            series={[
              { dataKey: 'callOI', label: 'Call OI', color: '#34d399' },
              { dataKey: 'putOI', label: 'Put OI', color: '#ef4444' },
            ]}
            showLegend
          />
        </ChartContainer>
      </Section>

      {/* HV vs IV + P/C Ratio */}
      <Section columns={2}>
        {hviv.length > 0 && (
          <ChartContainer title="HV vs IV · 30D" titleColor="#a78bfa" height={220}>
            <LineChart
              data={hviv.map((d) => ({ date: d.date, iv: d.iv30, hv: d.hv30 }))}
              series={[
                { dataKey: 'iv', label: 'IV', color: '#a78bfa' },
                { dataKey: 'hv', label: 'HV', color: '#fb923c' },
              ]}
              xKey="date"
              height={220}
              showLegend
            />
          </ChartContainer>
        )}
        <ChartContainer title="PUT/CALL RATIO · 90D" height={220}>
          <BarChart
            data={pcRatio.map((d) => ({ date: d.date.slice(5), ratio: d.ratio }))}
            dataKey="ratio"
            xKey="date"
            height={220}
            thresholds={{ high: 1.0, low: 0.7 }}
            referenceLine={1.0}
          />
        </ChartContainer>
      </Section>
    </div>
  );
}
