import { useState, Fragment } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Skeleton } from '@/components/ui/skeleton';
import { useTickerFinancials } from '@/hooks/use-ticker-data';
import { formatLargeNumber } from '@dataplat/sdk';
import type { Financial } from '@dataplat/sdk';
import { cn } from '@/lib/utils';

interface FinancialsTabProps {
  ticker: string | undefined;
}

function fmtM(val: number | null | undefined): string {
  if (val == null) return '—';
  const m = val / 1e6;
  if (m < 0) return `(${Math.abs(m).toFixed(1)})`;
  return m.toFixed(1);
}

function fmtPct(val: number | null | undefined): string {
  if (val == null) return '';
  return `${val >= 0 ? '' : '-'}${Math.abs(val).toFixed(1)}%`;
}

export function FinancialsTab({ ticker }: FinancialsTabProps) {
  const { data: financials = [], isLoading } = useTickerFinancials(ticker);
  const [timeframe, setTimeframe] = useState<'annual' | 'quarterly'>('annual');

  if (isLoading) {
    return (
      <div className="h-full p-4 flex flex-col gap-3">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-[500px]" />
      </div>
    );
  }

  const periods = financials.filter((f) => f.timeframe === timeframe).slice(0, timeframe === 'annual' ? 5 : 8);

  return (
    <Tabs defaultValue="income" className="h-full flex flex-col">
      <div className="flex items-center justify-between px-5 pt-4 pb-2 shrink-0">
        <TabsList>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="balance">Balance</TabsTrigger>
          <TabsTrigger value="cashflow">Cash Flow</TabsTrigger>
        </TabsList>
        <ToggleGroup type="single" value={timeframe} onValueChange={(v) => v && setTimeframe(v as 'annual' | 'quarterly')}>
          <ToggleGroupItem value="annual">Annual</ToggleGroupItem>
          <ToggleGroupItem value="quarterly">Quarterly</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto px-5 pb-4">
        <TabsContent value="income" className="mt-0">
          <FinTable periods={periods} tf={timeframe} sections={[
            { rows: [
              { label: 'Revenue', key: 'revenue', bold: true },
              { label: 'YoY Growth', computed: 'yoy', sourceKey: 'revenue', italic: true },
              { label: 'Cost of Revenue', key: 'costOfRevenue' },
            ]},
            { rows: [
              { label: 'Gross Profit', key: 'grossProfit', bold: true },
              { label: 'Gross Margin', computed: 'margin', numerKey: 'grossProfit', denomKey: 'revenue', italic: true },
            ]},
            { rows: [
              { label: 'R&D', key: 'researchAndDev' },
              { label: 'SG&A', key: 'sgaExpenses' },
              { label: 'Operating Expenses', key: 'operatingExpenses', bold: true },
            ]},
            { rows: [
              { label: 'Operating Income', key: 'operatingIncome', bold: true },
              { label: 'Op. Margin', computed: 'margin', numerKey: 'operatingIncome', denomKey: 'revenue', italic: true },
            ]},
            { rows: [
              { label: 'Net Income', key: 'netIncome', bold: true },
              { label: 'Net Margin', computed: 'margin', numerKey: 'netIncome', denomKey: 'revenue', italic: true },
              { label: 'EPS (Diluted)', key: 'dilutedEps', raw: true },
            ]},
          ]} />
        </TabsContent>
        <TabsContent value="balance" className="mt-0">
          <FinTable periods={periods} tf={timeframe} sections={[
            { rows: [
              { label: 'Total Assets', key: 'totalAssets', bold: true },
              { label: 'Cash', key: 'cashAndEquivalents' },
              { label: 'Current Assets', key: 'currentAssets' },
            ]},
            { rows: [
              { label: 'Total Liabilities', key: 'totalLiabilities', bold: true },
              { label: 'Current Liabilities', key: 'currentLiabilities' },
              { label: 'Long-Term Debt', key: 'longTermDebt' },
            ]},
            { rows: [
              { label: 'Total Equity', key: 'totalEquity', bold: true },
              { label: 'Retained Earnings', key: 'retainedEarnings' },
            ]},
          ]} />
        </TabsContent>
        <TabsContent value="cashflow" className="mt-0">
          <FinTable periods={periods} tf={timeframe} sections={[
            { rows: [
              { label: 'Operating CF', key: 'operatingCashFlow', bold: true },
              { label: 'D&A', key: 'depreciationAmortization' },
              { label: 'SBC', key: 'stockBasedCompensation' },
            ]},
            { rows: [
              { label: 'Investing CF', key: 'investingCashFlow', bold: true },
              { label: 'CapEx', key: 'capex' },
            ]},
            { rows: [
              { label: 'Financing CF', key: 'financingCashFlow', bold: true },
              { label: 'Dividends Paid', key: 'dividendsPaid' },
            ]},
          ]} />
        </TabsContent>
      </div>
    </Tabs>
  );
}

// ═══════════════════════════════════════════════════════════════
// Financial Table
// ═══════════════════════════════════════════════════════════════

interface FinRow {
  label: string; key?: string; bold?: boolean; italic?: boolean; raw?: boolean;
  computed?: 'yoy' | 'margin'; sourceKey?: string; numerKey?: string; denomKey?: string;
}

function FinTable({ periods, tf, sections }: { periods: Financial[]; tf: string; sections: { rows: FinRow[] }[] }) {
  if (periods.length === 0) return <div className="text-[12px] text-text-muted py-6 text-center">No data</div>;

  return (
    <table className="w-full border-collapse text-[12px]">
      <thead>
        <tr>
          <th className="px-3 py-2 text-left text-text-muted font-semibold border-b border-border-default min-w-[160px]" />
          {periods.map((p, pi) => (
            <th key={`${p.fiscalYear}-${p.fiscalPeriod}-${pi}`} className="px-3 py-2 text-right font-bold font-mono text-text-primary border-b border-border-default min-w-[90px]">
              {tf === 'annual' ? `FY${String(p.fiscalYear).slice(-2)}` : `${p.fiscalPeriod}`}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sections.map((section, si) => (
          <Fragment key={si}>
            {si > 0 && <tr><td colSpan={periods.length + 1} className="py-1 border-b border-border-default" /></tr>}
            {section.rows.map((row) => {
              if (row.computed === 'yoy') {
                return (
                  <tr key={row.label}>
                    <td className="px-3 py-1.5 italic text-text-muted pl-6">{row.label}</td>
                    {periods.map((p, pi) => {
                      const curr = (p as unknown as Record<string, unknown>)[row.sourceKey!] as number | null;
                      const prev = periods[pi + 1] ? (periods[pi + 1] as unknown as Record<string, unknown>)[row.sourceKey!] as number | null : null;
                      const yoy = curr != null && prev != null && prev !== 0 ? ((curr - prev) / Math.abs(prev)) * 100 : null;
                      return <td key={pi} className="px-3 py-1.5 text-right font-mono italic">
                        <span className={yoy != null ? (yoy >= 0 ? 'text-positive' : 'text-negative') : ''}>{yoy != null ? fmtPct(yoy) : ''}</span>
                      </td>;
                    })}
                  </tr>
                );
              }
              if (row.computed === 'margin') {
                return (
                  <tr key={row.label}>
                    <td className="px-3 py-1.5 italic text-text-muted pl-6">{row.label}</td>
                    {periods.map((p, pi) => {
                      const num = (p as unknown as Record<string, unknown>)[row.numerKey!] as number | null;
                      const den = (p as unknown as Record<string, unknown>)[row.denomKey!] as number | null;
                      const m = num != null && den != null && den !== 0 ? (num / den) * 100 : null;
                      return <td key={pi} className="px-3 py-1.5 text-right font-mono italic">
                        <span className={m != null ? (m >= 0 ? 'text-positive' : 'text-negative') : ''}>{m != null ? fmtPct(m) : ''}</span>
                      </td>;
                    })}
                  </tr>
                );
              }
              return (
                <tr key={row.label} className="hover:bg-surface-hover/50 transition-colors">
                  <td className={cn('px-3 py-1.5 text-text-secondary border-b border-border-subtle', row.bold && 'font-semibold text-text-primary')}>{row.label}</td>
                  {periods.map((p, pi) => {
                    const val = (p as unknown as Record<string, unknown>)[row.key!] as number | null;
                    return <td key={pi} className={cn('px-3 py-1.5 text-right font-mono border-b border-border-subtle', row.bold && 'font-semibold')}>
                      <span className={val != null && val < 0 ? 'text-negative' : 'text-text-primary'}>{val != null ? (row.raw ? val.toFixed(2) : fmtM(val)) : '—'}</span>
                    </td>;
                  })}
                </tr>
              );
            })}
          </Fragment>
        ))}
      </tbody>
    </table>
  );
}
