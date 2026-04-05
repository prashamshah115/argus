import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { useDilutionData } from '@/hooks/use-dilution-data';
import { formatLargeNumber } from '@dataplat/sdk';
import { cn } from '@/lib/utils';

interface DilutionTabProps {
  ticker: string | undefined;
}

export function DilutionTab({ ticker }: DilutionTabProps) {
  const { data, isLoading } = useDilutionData(ticker);

  if (isLoading || !data) {
    return (
      <div className="h-full flex flex-col gap-3 p-4">
        <Skeleton className="h-16" />
        <div className="flex-1 grid grid-cols-2 gap-3">
          <Skeleton className="h-full" />
          <Skeleton className="h-full" />
        </div>
      </div>
    );
  }

  const { snapshot: d, timeSeries } = data;

  // Prepare chart data
  const sharesData = timeSeries
    .filter((p) => p.sharesOutstanding != null)
    .map((p) => ({
      period: formatPeriodLabel(p.fiscalYear, p.fiscalPeriod),
      outstanding: p.sharesOutstanding != null ? p.sharesOutstanding / 1e9 : null,
      diluted: p.weightedAvgDiluted != null ? p.weightedAvgDiluted / 1e9 : null,
      basic: p.weightedAvgBasic != null ? p.weightedAvgBasic / 1e9 : null,
    }));

  const sbcData = timeSeries
    .filter((p) => p.sbc != null)
    .map((p) => ({
      period: formatPeriodLabel(p.fiscalYear, p.fiscalPeriod),
      sbc: p.sbc != null ? p.sbc / 1e6 : null,
      sbcPctRev: p.sbcPctRevenue,
    }));

  const buybackData = timeSeries
    .filter((p) => p.buybackValue != null || p.sharesIssuedOptions != null)
    .map((p) => ({
      period: formatPeriodLabel(p.fiscalYear, p.fiscalPeriod),
      buybacks: p.buybackValue != null ? p.buybackValue / 1e6 : 0,
      optionExercises: p.sharesIssuedOptions != null ? -(p.sharesIssuedOptions / 1e6) : 0,
    }));

  // Dilution breakdown for stacked bar
  const latestTs = timeSeries.at(-1);
  const breakdownItems = d ? [
    { label: 'Options', value: d.optionsOutstanding, color: 'var(--chart-1)' },
    { label: 'Unvested RSUs', value: d.unvestedRSU, color: 'var(--chart-2)' },
    { label: 'Warrants', value: d.warrantsOutstanding, color: 'var(--chart-6)' },
    { label: 'Convertible', value: d.convertibleDebt != null && d.convertibleConversionPrice != null && d.convertibleConversionPrice > 0
      ? d.convertibleDebt / d.convertibleConversionPrice : null, color: 'var(--chart-4)' },
  ].filter((b) => b.value != null && b.value > 0) : [];

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ═══ Metrics Strip ═══ */}
      <div className="shrink-0 px-5 pt-4 pb-3 border-b border-border-subtle bg-surface-secondary">
        <div className="flex items-center gap-6 text-[11px] flex-wrap">
          <KV label="Shares Out" value={d?.sharesOutstanding != null ? formatLargeNumber(d.sharesOutstanding) : '—'} />
          <KV label="Authorized" value={d?.sharesAuthorized != null ? formatLargeNumber(d.sharesAuthorized) : '—'} />
          <KV label="Headroom" value={d?.headroomPct != null ? `${d.headroomPct.toFixed(0)}%` : '—'} />
          <KV label="Dilution" value={d?.totalDilutionPct != null ? `${d.totalDilutionPct.toFixed(1)}%` : '—'} up={d?.totalDilutionPct != null ? d.totalDilutionPct < 5 : undefined} />
          <Separator />
          <KV label="SBC" value={d?.sbc != null ? formatLargeNumber(d.sbc) : '—'} />
          <KV label="SBC/Rev" value={d?.sbcPctRevenue != null ? `${d.sbcPctRevenue.toFixed(1)}%` : '—'} up={d?.sbcPctRevenue != null ? d.sbcPctRevenue < 10 : undefined} />
          <Separator />
          <KV label="Options" value={d?.optionsOutstanding != null ? formatLargeNumber(d.optionsOutstanding) : '—'} />
          <KV label="Opt Price" value={d?.optionsAvgPrice != null ? `$${d.optionsAvgPrice.toFixed(2)}` : '—'} />
          <KV label="Warrants" value={d?.warrantsOutstanding != null ? formatLargeNumber(d.warrantsOutstanding) : '—'} />
          <KV label="Conv Debt" value={d?.convertibleDebt != null ? formatLargeNumber(d.convertibleDebt) : '—'} />
          <KV label="RSUs" value={d?.unvestedRSU != null ? formatLargeNumber(d.unvestedRSU) : '—'} />
          <KV label="Net Buyback" value={d?.netBuybackShares != null ? formatLargeNumber(d.netBuybackShares) : '—'} up={d?.netBuybackShares != null ? d.netBuybackShares > 0 : undefined} />
        </div>
      </div>

      {/* ═══ Charts Grid ═══ */}
      <div className="flex-1 min-h-0 overflow-y-auto p-5">
        <div className="grid grid-cols-2 gap-4">
          {/* Shares Outstanding Over Time */}
          <ChartContainer
            title="SHARES OUTSTANDING"
            titleColor="var(--chart-1)"
            height={220}
            isEmpty={sharesData.length === 0}
          >
            <LineChart
              data={sharesData}
              series={[
                { dataKey: 'outstanding', label: 'Outstanding (B)', color: '#5b8cff' },
                { dataKey: 'diluted', label: 'Wtd Avg Diluted (B)', color: '#a78bfa', dashed: true },
              ]}
              xKey="period"
              height={220}
              showLegend
              showArea
              yTickFormatter={(v: number) => `${v.toFixed(1)}B`}
            />
          </ChartContainer>

          {/* SBC Over Time */}
          <ChartContainer
            title="STOCK-BASED COMPENSATION"
            titleColor="var(--chart-5)"
            height={220}
            isEmpty={sbcData.length === 0}
          >
            <BarChart
              data={sbcData}
              dataKey="sbc"
              xKey="period"
              height={220}
              color="#f87171"
              yTickFormatter={(v: number) => `$${v.toFixed(0)}M`}
            />
          </ChartContainer>

          {/* Dilution Breakdown */}
          <ChartContainer
            title="DILUTION BREAKDOWN"
            titleColor="var(--chart-8)"
            height={220}
            isEmpty={breakdownItems.length === 0}
          >
            <DilutionBreakdown
              items={breakdownItems}
              sharesOutstanding={d?.sharesOutstanding ?? 0}
            />
          </ChartContainer>

          {/* Buybacks vs Issuance */}
          <ChartContainer
            title="BUYBACKS & ISSUANCE"
            titleColor="var(--chart-3)"
            height={220}
            isEmpty={buybackData.length === 0}
          >
            <BarChart
              data={buybackData}
              dataKey="buybacks"
              series={[
                { dataKey: 'buybacks', label: 'Buybacks ($M)', color: '#34d399' },
                { dataKey: 'optionExercises', label: 'Option Ex. ($M)', color: '#f87171' },
              ]}
              xKey="period"
              height={220}
              showLegend
              yTickFormatter={(v: number) => `$${v.toFixed(0)}M`}
            />
          </ChartContainer>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════

function KV({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <span className="text-text-muted">
      {label}: <span className={cn('font-mono font-semibold', up === true ? 'text-positive' : up === false ? 'text-negative' : 'text-text-primary')}>{value}</span>
    </span>
  );
}

function Separator() {
  return <span className="w-px h-3 bg-border-default" />;
}

function formatPeriodLabel(fy: string, fp: string): string {
  const yr = fy.length === 4 ? fy.slice(2) : fy;
  return fp === 'FY' ? `FY${yr}` : `${fp}'${yr}`;
}

// ═══════════════════════════════════════════════════════════════
// Dilution Breakdown (horizontal bars)
// ═══════════════════════════════════════════════════════════════

function DilutionBreakdown({
  items,
  sharesOutstanding,
}: {
  items: { label: string; value: number | null; color: string }[];
  sharesOutstanding: number;
}) {
  const maxVal = Math.max(...items.map((i) => i.value ?? 0), 1);

  return (
    <div className="flex flex-col gap-3 py-2">
      {items.map((item) => {
        const val = item.value ?? 0;
        const pct = sharesOutstanding > 0 ? (val / sharesOutstanding) * 100 : 0;
        const barWidth = Math.max((val / maxVal) * 100, 2);

        return (
          <div key={item.label} className="flex items-center gap-3">
            <span className="text-[11px] text-text-secondary w-24 shrink-0">{item.label}</span>
            <div className="flex-1 h-5 bg-surface-tertiary rounded-sm overflow-hidden relative">
              <div
                className="h-full rounded-sm transition-all duration-300"
                style={{ width: `${barWidth}%`, backgroundColor: item.color, opacity: 0.7 }}
              />
            </div>
            <span className="font-mono text-[11px] text-text-primary w-16 text-right shrink-0">
              {formatLargeNumber(val)}
            </span>
            <span className="font-mono text-[10px] text-text-muted w-12 text-right shrink-0">
              {pct.toFixed(1)}%
            </span>
          </div>
        );
      })}
      {items.length > 0 && (
        <div className="flex items-center gap-3 border-t border-border-subtle pt-2 mt-1">
          <span className="text-[11px] text-text-primary font-semibold w-24 shrink-0">Total</span>
          <div className="flex-1" />
          <span className="font-mono text-[11px] text-text-primary font-semibold w-16 text-right shrink-0">
            {formatLargeNumber(items.reduce((s, i) => s + (i.value ?? 0), 0))}
          </span>
          <span className="font-mono text-[10px] text-text-primary font-semibold w-12 text-right shrink-0">
            {sharesOutstanding > 0
              ? `${(items.reduce((s, i) => s + (i.value ?? 0), 0) / sharesOutstanding * 100).toFixed(1)}%`
              : '—'}
          </span>
        </div>
      )}
    </div>
  );
}
