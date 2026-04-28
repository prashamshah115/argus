import { Globe } from 'lucide-react';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/data/error-state';
import { MetricCard } from '@/components/data/metric-card';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { BarChart } from '@/components/charts/bar-chart';
import { SpreadChart } from '@/components/charts/spread-chart';
import { useMacroData } from '@/hooks/use-macro-data';

export function MacroPage() {
  const { data, isLoading, isError, refetch } = useMacroData();

  if (isError) {
    return (
      <PageShell header={<PageHeader icon={<Globe size={18} strokeWidth={1.8} />} title="Macro" />}>
        <ErrorState
          title="Macro data unavailable"
          description="Economic data failed to load. Check your connection and try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

  if (isLoading || !data) {
    return (
      <PageShell header={<PageHeader icon={<Globe size={18} strokeWidth={1.8} />} title="Macro" />}>
        <div className="grid grid-cols-[1fr_2fr] gap-3">
          <Skeleton className="h-[260px]" />
          <Skeleton className="h-[260px]" />
        </div>
        <Skeleton className="h-[180px]" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-[200px]" />
          <Skeleton className="h-[200px]" />
          <Skeleton className="h-[200px]" />
        </div>
      </PageShell>
    );
  }

  const { yields, curve, inflation, labor, inflExp } = data;

  // Latest values for metric headers
  const latestCPI = inflation.at(-1);
  const latestUnemp = labor.at(-1);
  const latestInflExp5Y = inflExp.at(-1);

  return (
    <PageShell
      header={<PageHeader icon={<Globe size={18} strokeWidth={1.8} />} title="Macro Dashboard" />}
    >
      {/* Row 1: Yield Curve + Treasury Yields */}
      <Section columns={2}>
        <ChartContainer title="YIELD CURVE · 2026-04-02" height={240}>
          <BarChart
            data={curve.filter((d) => d.yield != null).map((d) => ({ maturity: d.maturity, yield: d.yield! }))}
            dataKey="yield"
            xKey="maturity"
            height={240}
            barColors={['#34d399', '#34d399', '#5b8cff', '#5b8cff', '#a78bfa', '#a78bfa', '#e879f9']}
            yTickFormatter={(v) => `${v.toFixed(1)}%`}
          />
        </ChartContainer>
        <ChartContainer title="TREASURY YIELDS · 2020–PRESENT" height={240}>
          <LineChart
            data={yields.map((d) => ({ date: d.date, y2: d.yield2Year, y10: d.yield10Year, y30: d.yield30Year }))}
            series={[
              { dataKey: 'y2', label: '2Y', color: '#a78bfa' },
              { dataKey: 'y10', label: '10Y', color: '#e879f9' },
              { dataKey: 'y30', label: '30Y', color: '#5b8cff' },
            ]}
            xKey="date"
            height={240}
            showLegend
          />
        </ChartContainer>
      </Section>

      {/* 2s10s Spread */}
      <ChartContainer title="2s10s SPREAD · 2020–PRESENT" height={180}>
        <SpreadChart data={yields} height={180} />
      </ChartContainer>

      {/* Small Multiples */}
      <Section columns={3}>
        <div>
          <MetricCard
            label="CPI (Inflation)"
            value={latestCPI?.cpi != null ? `${latestCPI.cpi.toFixed(2)}%` : '—'}
            className="mb-3"
          />
          <ChartContainer height={140}>
            <LineChart
              data={inflation.map((d) => ({ date: d.date, cpi: d.cpi }))}
              series={[{ dataKey: 'cpi', label: 'CPI', color: '#fb923c' }]}
              xKey="date"
              height={140}
              showArea
            />
          </ChartContainer>
        </div>

        <div>
          <MetricCard
            label="Unemployment Rate"
            value={latestUnemp?.unemploymentRate != null ? `${latestUnemp.unemploymentRate.toFixed(2)}%` : '—'}
            className="mb-3"
          />
          <ChartContainer height={140}>
            <LineChart
              data={labor.map((d) => ({ date: d.date, unemp: d.unemploymentRate }))}
              series={[{ dataKey: 'unemp', label: 'Unemp', color: '#38bdf8' }]}
              xKey="date"
              height={140}
              showArea
            />
          </ChartContainer>
        </div>

        <div>
          <MetricCard
            label="Inflation Expectations · 5Y"
            value={latestInflExp5Y?.model5Year != null ? `${latestInflExp5Y.model5Year.toFixed(2)}%` : '—'}
            className="mb-3"
          />
          <ChartContainer height={140}>
            <LineChart
              data={inflExp.map((d) => ({ date: d.date, y5: d.model5Year }))}
              series={[{ dataKey: 'y5', label: '5Y', color: '#e879f9' }]}
              xKey="date"
              height={140}
              showArea
            />
          </ChartContainer>
        </div>
      </Section>
    </PageShell>
  );
}
