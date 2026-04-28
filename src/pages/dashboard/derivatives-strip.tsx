import type { IVGauge, PutCallRatioPoint, GEXPoint } from '@dataplat/sdk';
import { formatLargeNumber } from '@dataplat/sdk';
import { Section } from '@/components/layout/section';
import { Card, CardTitle } from '@/components/ui/card';
import { GEXChart } from '@/components/charts/gex-chart';
import { BarChart } from '@/components/charts/bar-chart';

interface DerivativesStripProps {
  ivGauge: IVGauge | null;
  pcRatio: PutCallRatioPoint[];
  gex: GEXPoint[];
  spyPrice?: number;
}

export function DerivativesStrip({ ivGauge, pcRatio, gex, spyPrice }: DerivativesStripProps) {
  const pcLatest = pcRatio.at(-1);
  const pcSentiment = pcLatest
    ? pcLatest.ratio > 1 ? 'BEARISH' : pcLatest.ratio > 0.7 ? 'NEUTRAL' : 'BULLISH'
    : null;

  return (
    <Section columns={3}>
      {/* IV Gauge */}
      {ivGauge && (
        <Card>
          <CardTitle>SPY IMPLIED VOLATILITY</CardTitle>
          <div className="flex flex-col gap-2.5">
            <div className="font-mono text-[36px] font-semibold text-chart-8 leading-none">
              {(ivGauge.currentIV * 100).toFixed(1)}%
            </div>
            <div className="flex flex-col gap-1">
              <div className="relative h-3 rounded-md bg-surface-tertiary overflow-hidden">
                <div
                  className="h-full rounded-sm"
                  style={{
                    width: `${ivGauge.percentileRank}%`,
                    background: 'linear-gradient(90deg, #34d399, #fbbf24, #f87171)',
                  }}
                />
              </div>
              <span className="font-mono text-[11px] text-text-muted">
                {ivGauge.percentileRank.toFixed(0)}th percentile · 1Y
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">1Y Range</span>
              <span className="font-mono text-[12px] text-text-secondary">
                {(ivGauge.min1Y * 100).toFixed(1)}% — {(ivGauge.max1Y * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </Card>
      )}

      {/* Put/Call Ratio */}
      {pcLatest && (
        <Card>
          <CardTitle>PUT/CALL RATIO · SPY · 60D</CardTitle>
          <div className="flex items-baseline gap-2.5 mb-2">
            <span className="font-mono text-[30px] font-semibold text-text-primary">
              {pcLatest.ratio.toFixed(2)}
            </span>
            <span className={`text-[10px] font-bold tracking-[0.08em] font-mono px-2 py-0.5 rounded-sm ${
              pcSentiment === 'BEARISH' ? 'text-negative bg-negative-dim' :
              pcSentiment === 'BULLISH' ? 'text-positive bg-positive-dim' :
              'text-warning bg-warning/12'
            }`}>
              {pcSentiment}
            </span>
          </div>
          <BarChart
            data={pcRatio.slice(-30).map((p) => ({ date: p.date.slice(5), ratio: p.ratio }))}
            dataKey="ratio"
            xKey="date"
            height={80}
            thresholds={{ high: 1.0, low: 0.7 }}
          />
        </Card>
      )}

      {/* GEX */}
      {gex.length > 0 && (
        <Card>
          <CardTitle className="text-chart-3">GAMMA EXPOSURE · SPY</CardTitle>
          <GEXChart data={gex} currentPrice={spyPrice} height={180} />
        </Card>
      )}
    </Section>
  );
}
