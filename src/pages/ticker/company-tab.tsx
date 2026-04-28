import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { useTickerInfo, useTickerFinancials } from '@/hooks/use-ticker-data';
import { formatLargeNumber } from '@dataplat/sdk';
import { cn } from '@/lib/utils';
import { FinancialsTab } from './financials-tab';
import { FilingsTab } from './filings-tab';
import { DilutionTab } from './dilution-tab';

interface CompanyTabProps {
  ticker: string | undefined;
}

export function CompanyTab({ ticker }: CompanyTabProps) {
  const { data: info, isLoading: infoLoading } = useTickerInfo(ticker);
  const { data: financials = [] } = useTickerFinancials(ticker);
  const [subTab, setSubTab] = useState('financials');
  const [showFullDesc, setShowFullDesc] = useState(false);

  const fin = financials.find((f) => f.timeframe === 'annual');
  const grossMargin = fin?.revenue && fin.grossProfit != null ? (fin.grossProfit / fin.revenue * 100) : null;
  const netMargin = fin?.revenue && fin.netIncome != null ? (fin.netIncome / fin.revenue * 100) : null;
  const fcf = fin?.operatingCashFlow != null && fin?.capex != null ? fin.operatingCashFlow - Math.abs(fin.capex) : null;
  const debtToEquity = fin?.totalLiabilities != null && fin?.totalEquity != null && fin.totalEquity > 0 ? fin.totalLiabilities / fin.totalEquity : null;
  const roe = fin?.netIncome != null && fin?.totalEquity != null && fin.totalEquity > 0 ? (fin.netIncome / fin.totalEquity) * 100 : null;

  const desc = info?.description ?? '';
  const truncatedDesc = desc.length > 200 ? desc.slice(0, 200) + '...' : desc;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* ═══ Company Header Strip ═══ */}
      <div className="shrink-0 px-5 pt-3 pb-2 border-b border-border-subtle bg-surface-secondary">
        <div className="flex items-baseline gap-3 mb-1.5">
          <h2 className="font-display text-[18px] font-semibold text-text-primary">
            {infoLoading ? <Skeleton className="h-5 w-40 inline-block" /> : (info?.name ?? ticker)}
          </h2>
          <div className="flex items-center gap-2 text-[11px] text-text-muted">
            {info?.sicDescription && <span>{info.sicDescription}</span>}
            {info?.exchange && <span>· {info.exchange}</span>}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="flex items-center gap-4 text-[11px] flex-wrap mb-1.5">
          <KV label="Mkt Cap" value={info?.marketCap != null ? formatLargeNumber(info.marketCap) : '—'} />
          <KV label="Gross" value={grossMargin != null ? `${grossMargin.toFixed(1)}%` : '—'} up={grossMargin != null ? grossMargin > 40 : undefined} />
          <KV label="Net" value={netMargin != null ? `${netMargin.toFixed(1)}%` : '—'} up={netMargin != null ? netMargin > 0 : undefined} />
          <KV label="D/E" value={debtToEquity != null ? `${debtToEquity.toFixed(2)}x` : '—'} />
          <KV label="ROE" value={roe != null ? `${roe.toFixed(1)}%` : '—'} up={roe != null ? roe > 0 : undefined} />
          <KV label="FCF" value={fcf != null ? formatLargeNumber(fcf) : '—'} up={fcf != null ? fcf > 0 : undefined} />
        </div>

        {/* Description + Sub-tabs row */}
        <div className="flex items-start justify-between gap-4">
          {desc ? (
            <p className="text-[11px] text-text-muted leading-[1.5] flex-1 max-w-[720px]">
              {showFullDesc ? desc : truncatedDesc}
              {desc.length > 200 && (
                <button
                  onClick={() => setShowFullDesc(!showFullDesc)}
                  className="ml-1 text-accent cursor-pointer bg-transparent border-none hover:underline text-[11px]"
                >
                  {showFullDesc ? 'less' : 'more'}
                </button>
              )}
            </p>
          ) : (
            <div className="flex-1" />
          )}

          <Tabs value={subTab} onValueChange={setSubTab} className="shrink-0">
            <TabsList>
              <TabsTrigger value="financials">Financials</TabsTrigger>
              <TabsTrigger value="filings">Filings</TabsTrigger>
              <TabsTrigger value="dilution">Dilution</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </div>

      {/* ═══ Sub-tab Content ═══ */}
      <div className="flex-1 min-h-0 overflow-hidden">
        {subTab === 'financials' && <FinancialsTab ticker={ticker} />}
        {subTab === 'filings' && <FilingsTab ticker={ticker} />}
        {subTab === 'dilution' && <DilutionTab ticker={ticker} />}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════

function KV({ label, value, up }: { label: string; value: string; up?: boolean }) {
  return (
    <span className="text-text-muted">
      {label}: <span className={cn('font-mono font-semibold', up === true ? 'text-positive' : up === false ? 'text-negative' : 'text-text-primary')}>{value}</span>
    </span>
  );
}
