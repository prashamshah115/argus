import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, GitCompareArrows } from 'lucide-react';
import { useQueries, useQuery } from '@tanstack/react-query';
import { PageShell } from '@/components/layout/page-shell';
import { PageHeader } from '@/components/layout/page-header';
import { Section } from '@/components/layout/section';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Card, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ChartContainer } from '@/components/charts/chart-container';
import { LineChart } from '@/components/charts/line-chart';
import { ChangeBadge } from '@/components/data/change-badge';
import { ErrorState } from '@/components/data/error-state';
import { CHART_THEME } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';
import {
  COMMODITY_EQUITY_PROXIES,
  PROXY_COMMODITY_TICKERS,
  PROXY_GROUPS,
  type ProxyBasket,
  type ProxyGroup,
} from '@/data/commodity-proxies';
import {
  getCommodityEquityLinkage,
  getCommodityOHLCV,
  getOHLCVMulti,
  getRollingCorrelation,
} from '@/lib/sdk';
import type { CommodityEquityLinkagePoint } from '@dataplat/sdk';

type LookbackDays = 90 | 180 | 365;
type SortKey = 'group' | 'correlation' | 'beta' | 'divergence' | 'z';
type SortDir = 'asc' | 'desc';

interface BasketAggregates {
  ticker: string;
  basket: ProxyBasket;
  data: CommodityEquityLinkagePoint[];
  avgCorrelation: number;
  avgBeta: number;
  avgDivergence21dPct: number;
  maxAbsZ: number;
  status: 'tracking' | 'diverging' | 'inverted';
}

const GROUP_COLORS: Record<ProxyGroup, string> = {
  Metals: CHART_THEME.series[0]!,
  Energy: CHART_THEME.series[5]!,
  Agriculture: CHART_THEME.series[2]!,
  Softs: CHART_THEME.series[3]!,
};

function avg(xs: number[]): number {
  if (xs.length === 0) return 0;
  return xs.reduce((s, x) => s + x, 0) / xs.length;
}

function aggregateBasket(
  ticker: string,
  basket: ProxyBasket,
  data: CommodityEquityLinkagePoint[],
): BasketAggregates {
  const correlations = data.map((d) => d.correlation).filter((x) => Number.isFinite(x));
  const betas = data.map((d) => d.beta).filter((x) => Number.isFinite(x));
  const divs = data
    .map((d) => d.divergence21dPct)
    .filter((x): x is number => x != null && Number.isFinite(x));
  const zs = data
    .map((d) => d.divergenceZ)
    .filter((x): x is number => x != null && Number.isFinite(x));

  const avgCorrelation = avg(correlations);
  const avgBeta = avg(betas);
  const avgDivergence21dPct = avg(divs);
  const maxAbsZ = zs.length > 0 ? Math.max(...zs.map(Math.abs)) : 0;

  let status: BasketAggregates['status'];
  if (avgCorrelation < 0.1) status = 'inverted';
  else if (maxAbsZ >= 1.5 || Math.abs(avgDivergence21dPct) >= 5) status = 'diverging';
  else status = 'tracking';

  return {
    ticker,
    basket,
    data,
    avgCorrelation,
    avgBeta,
    avgDivergence21dPct,
    maxAbsZ,
    status,
  };
}

function statusStyles(status: BasketAggregates['status']) {
  switch (status) {
    case 'tracking':
      return 'text-positive bg-positive-dim';
    case 'diverging':
      return 'text-amber-400 bg-amber-400/10';
    case 'inverted':
      return 'text-negative bg-negative-dim';
  }
}

function formatPct(n: number | null | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '—';
  const sign = n > 0 ? '+' : '';
  return `${sign}${n.toFixed(digits)}%`;
}

function formatNum(n: number | null | undefined, digits = 2): string {
  if (n == null || !Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

export function CommodityLinkagePage() {
  const navigate = useNavigate();
  const [lookback, setLookback] = useState<LookbackDays>(365);
  const [selectedTicker, setSelectedTicker] = useState<string | null>(
    PROXY_COMMODITY_TICKERS[0] ?? null,
  );
  const [sortKey, setSortKey] = useState<SortKey>('z');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [groupFilter, setGroupFilter] = useState<ProxyGroup | 'All'>('All');

  // Fetch linkage data for every commodity in the proxy map
  const linkageQueries = useQueries({
    queries: PROXY_COMMODITY_TICKERS.map((commodityTicker) => {
      const basket = COMMODITY_EQUITY_PROXIES[commodityTicker]!;
      return {
        queryKey: [
          'commodity-equity-linkage',
          commodityTicker,
          basket.equities.slice().sort().join(','),
          lookback,
        ],
        queryFn: () => getCommodityEquityLinkage(commodityTicker, basket.equities, lookback),
        staleTime: 300_000,
      };
    }),
  });

  const aggregates = useMemo<BasketAggregates[]>(() => {
    return PROXY_COMMODITY_TICKERS.map((ticker, i) => {
      const basket = COMMODITY_EQUITY_PROXIES[ticker]!;
      const data = linkageQueries[i]?.data ?? [];
      return aggregateBasket(ticker, basket, data);
    });
  }, [linkageQueries]);

  const isInitialLoading = linkageQueries.some((q) => q.isLoading);
  const allErrored = linkageQueries.length > 0 && linkageQueries.every((q) => q.isError);
  const firstErrorMessage = useMemo(() => {
    const e = linkageQueries.find((q) => q.error)?.error;
    if (!e) return undefined;
    return e instanceof Error ? e.message : String(e);
  }, [linkageQueries]);

  // Diverging strip: top 5 (commodity, equity) pairs by |Z|
  const divergingPairs = useMemo(() => {
    const flat: { commodityTicker: string; basket: ProxyBasket; point: CommodityEquityLinkagePoint }[] = [];
    for (const agg of aggregates) {
      for (const p of agg.data) {
        if (p.divergenceZ != null && Number.isFinite(p.divergenceZ)) {
          flat.push({ commodityTicker: agg.ticker, basket: agg.basket, point: p });
        }
      }
    }
    flat.sort((a, b) => Math.abs(b.point.divergenceZ!) - Math.abs(a.point.divergenceZ!));
    return flat.slice(0, 5);
  }, [aggregates]);

  // Filtered + sorted leaderboard
  const sortedAggregates = useMemo(() => {
    const filtered = groupFilter === 'All'
      ? aggregates
      : aggregates.filter((a) => a.basket.group === groupFilter);

    const sorted = [...filtered].sort((a, b) => {
      const dir = sortDir === 'desc' ? -1 : 1;
      switch (sortKey) {
        case 'group':
          return dir * a.basket.group.localeCompare(b.basket.group);
        case 'correlation':
          return dir * (a.avgCorrelation - b.avgCorrelation);
        case 'beta':
          return dir * (a.avgBeta - b.avgBeta);
        case 'divergence':
          return dir * (a.avgDivergence21dPct - b.avgDivergence21dPct);
        case 'z':
          return dir * (a.maxAbsZ - b.maxAbsZ);
      }
    });
    return sorted;
  }, [aggregates, groupFilter, sortKey, sortDir]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(sortDir === 'desc' ? 'asc' : 'desc');
    } else {
      setSortKey(key);
      setSortDir('desc');
    }
  }

  const selectedAgg = aggregates.find((a) => a.ticker === selectedTicker) ?? null;

  return (
    <PageShell
      header={
        <PageHeader
          icon={<GitCompareArrows size={18} strokeWidth={1.8} />}
          title="Commodity ↔ Equity Linkage"
          subtitle="Beta · Correlation · Divergence"
        >
          <button
            onClick={() => navigate('/commodities')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[12px] font-medium text-text-muted hover:text-text-secondary hover:bg-surface-hover transition-colors duration-[120ms] cursor-pointer"
            aria-label="Back to Commodities"
          >
            <ArrowLeft size={14} strokeWidth={1.8} />
            Commodities
          </button>
          <ToggleGroup
            type="single"
            value={String(lookback)}
            onValueChange={(v) => v && setLookback(Number(v) as LookbackDays)}
          >
            <ToggleGroupItem value="90">90D</ToggleGroupItem>
            <ToggleGroupItem value="180">180D</ToggleGroupItem>
            <ToggleGroupItem value="365">1Y</ToggleGroupItem>
          </ToggleGroup>
        </PageHeader>
      }
    >
      {allErrored ? (
        <ErrorState
          title="Failed to load linkage data"
          description={firstErrorMessage ?? 'Unknown error.'}
        />
      ) : (
        <>
          {/* Diverging strip */}
          <Section title="MOST DIVERGENT PAIRS (21D Z-SCORE)">
            {isInitialLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-[88px]" />
                ))}
              </div>
            ) : divergingPairs.length === 0 ? (
              <Card>
                <div className="text-[13px] text-text-muted text-center py-6">
                  No divergent pairs yet — check back when more data is loaded.
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {divergingPairs.map(({ commodityTicker, basket, point }) => (
                  <button
                    key={`${commodityTicker}-${point.ticker}`}
                    onClick={() => setSelectedTicker(commodityTicker)}
                    className="text-left rounded-lg border border-border-subtle bg-surface-secondary p-3 hover:border-border-default transition-colors duration-[120ms] cursor-pointer"
                  >
                    <div
                      className="text-[10px] font-semibold uppercase tracking-[0.06em] mb-1"
                      style={{ color: GROUP_COLORS[basket.group] }}
                    >
                      {basket.name} ↔ {point.ticker}
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono font-semibold text-[18px] text-text-primary leading-none">
                        Z {formatNum(point.divergenceZ, 2)}
                      </span>
                      {point.divergence21dPct != null && (
                        <ChangeBadge value={point.divergence21dPct} />
                      )}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-text-muted">
                      β {formatNum(point.beta, 2)} · ρ {formatNum(point.correlation, 2)}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </Section>

          {/* Leaderboard */}
          <Section
            title={`PAIR LEADERBOARD${groupFilter !== 'All' ? ` · ${groupFilter.toUpperCase()}` : ''}`}
          >
            <div className="mb-3 flex items-center gap-2">
              <ToggleGroup
                type="single"
                value={groupFilter}
                onValueChange={(v) => v && setGroupFilter(v as ProxyGroup | 'All')}
              >
                <ToggleGroupItem value="All">All</ToggleGroupItem>
                {PROXY_GROUPS.map((g) => (
                  <ToggleGroupItem key={g} value={g}>
                    {g}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>

            <Card className="p-0 overflow-hidden">
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="border-b border-border-subtle text-text-muted">
                    <SortableHeader
                      active={sortKey === 'group'}
                      dir={sortDir}
                      onClick={() => toggleSort('group')}
                      align="left"
                    >
                      Pair
                    </SortableHeader>
                    <th className="text-left px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                      Equities
                    </th>
                    <SortableHeader
                      active={sortKey === 'correlation'}
                      dir={sortDir}
                      onClick={() => toggleSort('correlation')}
                    >
                      Avg ρ
                    </SortableHeader>
                    <SortableHeader
                      active={sortKey === 'beta'}
                      dir={sortDir}
                      onClick={() => toggleSort('beta')}
                    >
                      Avg β
                    </SortableHeader>
                    <SortableHeader
                      active={sortKey === 'divergence'}
                      dir={sortDir}
                      onClick={() => toggleSort('divergence')}
                    >
                      21D Diverge
                    </SortableHeader>
                    <SortableHeader
                      active={sortKey === 'z'}
                      dir={sortDir}
                      onClick={() => toggleSort('z')}
                    >
                      Max |Z|
                    </SortableHeader>
                    <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {isInitialLoading ? (
                    [0, 1, 2, 3, 4].map((i) => (
                      <tr key={i} className="border-b border-border-subtle">
                        <td colSpan={7} className="px-3 py-2">
                          <Skeleton className="h-7 w-full" />
                        </td>
                      </tr>
                    ))
                  ) : sortedAggregates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-text-muted">
                        No baskets in this group.
                      </td>
                    </tr>
                  ) : (
                    sortedAggregates.map((agg) => {
                      const isSelected = agg.ticker === selectedTicker;
                      return (
                        <tr
                          key={agg.ticker}
                          onClick={() => setSelectedTicker(agg.ticker)}
                          className={cn(
                            'border-b border-border-subtle cursor-pointer transition-colors duration-[120ms]',
                            isSelected ? 'bg-surface-hover' : 'hover:bg-surface-hover/60',
                          )}
                        >
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <span
                                className="inline-block h-2 w-2 rounded-full"
                                style={{ background: GROUP_COLORS[agg.basket.group] }}
                              />
                              <span className="font-medium text-text-primary">{agg.basket.name}</span>
                              <span className="font-mono text-[11px] text-text-muted">
                                {agg.ticker}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px] text-text-secondary">
                            {agg.basket.equities.join(' · ')}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-text-primary">
                            {formatNum(agg.avgCorrelation, 2)}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-text-primary">
                            {formatNum(agg.avgBeta, 2)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span
                              className={cn(
                                'font-mono',
                                agg.avgDivergence21dPct >= 0 ? 'text-positive' : 'text-negative',
                              )}
                            >
                              {formatPct(agg.avgDivergence21dPct, 1)}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-text-primary">
                            {formatNum(agg.maxAbsZ, 2)}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <span
                              className={cn(
                                'inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold uppercase tracking-[0.04em]',
                                statusStyles(agg.status),
                              )}
                            >
                              {agg.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </Card>
          </Section>

          {/* Detail panel */}
          {selectedAgg && (
            <PairDetail aggregate={selectedAgg} lookback={lookback} />
          )}
        </>
      )}
    </PageShell>
  );
}

function SortableHeader({
  children,
  active,
  dir,
  onClick,
  align = 'right',
}: {
  children: React.ReactNode;
  active: boolean;
  dir: SortDir;
  onClick: () => void;
  align?: 'left' | 'right';
}) {
  return (
    <th
      onClick={onClick}
      className={cn(
        'px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px] cursor-pointer select-none hover:text-text-primary',
        align === 'right' ? 'text-right' : 'text-left',
        active && 'text-text-primary',
      )}
    >
      <span className="inline-flex items-center gap-1">
        {children}
        {active && <span className="text-[9px]">{dir === 'desc' ? '▼' : '▲'}</span>}
      </span>
    </th>
  );
}

function PairDetail({
  aggregate,
  lookback,
}: {
  aggregate: BasketAggregates;
  lookback: LookbackDays;
}) {
  const start = useMemo(
    () => new Date(Date.now() - lookback * 86_400_000).toISOString().slice(0, 10),
    [lookback],
  );

  const commodityOhlcvQuery = useQuery({
    queryKey: ['commodity-ohlcv', aggregate.ticker, start],
    queryFn: () => getCommodityOHLCV(aggregate.ticker, { start }),
    staleTime: 60_000,
  });

  const equityOhlcvQuery = useQuery({
    queryKey: ['linkage-equity-ohlcv', aggregate.basket.equities.slice().sort().join(','), start],
    queryFn: () =>
      getOHLCVMulti({ tickers: aggregate.basket.equities, interval: '1d', start }),
    staleTime: 60_000,
    enabled: aggregate.basket.equities.length > 0,
  });

  const rollingQueries = useQueries({
    queries: aggregate.basket.equities.map((eq) => ({
      queryKey: ['rolling-correlation', aggregate.ticker, eq, 30, lookback],
      queryFn: () => getRollingCorrelation(aggregate.ticker, eq, 30, lookback),
      staleTime: 300_000,
    })),
  });

  // Build normalized price series (base 100)
  const normalizedSeries = useMemo(() => {
    const com = commodityOhlcvQuery.data ?? [];
    const eqs = equityOhlcvQuery.data ?? [];

    const dateSet = new Set<string>();
    com.forEach((b) => dateSet.add(b.date));
    eqs.forEach((b) => dateSet.add(b.time));
    const dates = Array.from(dateSet).sort();

    const comByDate = new Map(com.map((b) => [b.date, b.close]));
    const equityByTickerDate = new Map<string, Map<string, number>>();
    for (const eq of aggregate.basket.equities) {
      equityByTickerDate.set(eq, new Map());
    }
    for (const b of eqs) {
      equityByTickerDate.get(b.ticker)?.set(b.time, b.close);
    }

    const firstCom = com[0]?.close;
    const firstEqByTicker = new Map<string, number | undefined>();
    for (const eq of aggregate.basket.equities) {
      const map = equityByTickerDate.get(eq);
      const firstDate = dates.find((d) => map?.has(d));
      firstEqByTicker.set(eq, firstDate ? map?.get(firstDate) : undefined);
    }

    return dates.map((date) => {
      const row: Record<string, string | number | null> = { date };
      const comClose = comByDate.get(date);
      row[aggregate.ticker] =
        comClose != null && firstCom && firstCom > 0 ? (comClose / firstCom) * 100 : null;
      for (const eq of aggregate.basket.equities) {
        const eqClose = equityByTickerDate.get(eq)?.get(date);
        const firstEq = firstEqByTicker.get(eq);
        row[eq] = eqClose != null && firstEq && firstEq > 0 ? (eqClose / firstEq) * 100 : null;
      }
      return row;
    });
  }, [commodityOhlcvQuery.data, equityOhlcvQuery.data, aggregate]);

  const normalizedSeriesDef = useMemo(() => {
    const series: { dataKey: string; label: string; color?: string; dashed?: boolean }[] = [
      {
        dataKey: aggregate.ticker,
        label: aggregate.basket.name,
        color: GROUP_COLORS[aggregate.basket.group],
        dashed: true,
      },
    ];
    aggregate.basket.equities.forEach((eq, i) => {
      series.push({
        dataKey: eq,
        label: eq,
        color: CHART_THEME.series[(i + 1) % CHART_THEME.series.length],
      });
    });
    return series;
  }, [aggregate]);

  // Build rolling correlation chart data
  const rollingData = useMemo(() => {
    const dateSet = new Set<string>();
    rollingQueries.forEach((q) => q.data?.forEach((p) => dateSet.add(p.date)));
    const dates = Array.from(dateSet).sort();

    const byEqDate = new Map<string, Map<string, number>>();
    aggregate.basket.equities.forEach((eq, i) => {
      const m = new Map<string, number>();
      const data = rollingQueries[i]?.data ?? [];
      for (const p of data) {
        m.set(p.date, p.correlation);
      }
      byEqDate.set(eq, m);
    });

    return dates.map((date) => {
      const row: Record<string, string | number | null> = { date };
      for (const eq of aggregate.basket.equities) {
        row[eq] = byEqDate.get(eq)?.get(date) ?? null;
      }
      return row;
    });
  }, [rollingQueries, aggregate]);

  const rollingSeriesDef = useMemo(
    () =>
      aggregate.basket.equities.map((eq, i) => ({
        dataKey: eq,
        label: eq,
        color: CHART_THEME.series[(i + 1) % CHART_THEME.series.length],
      })),
    [aggregate],
  );

  const isPriceLoading = commodityOhlcvQuery.isLoading || equityOhlcvQuery.isLoading;
  const isRollingLoading = rollingQueries.some((q) => q.isLoading);

  return (
    <Section
      title={`${aggregate.basket.name.toUpperCase()} BASKET DETAIL`}
      titleColor={GROUP_COLORS[aggregate.basket.group]}
    >
      <Card className="mb-3">
        <div className="text-[12px] text-text-secondary leading-relaxed">
          {aggregate.basket.rationale}
        </div>
      </Card>

      <Section columns={2}>
        <ChartContainer
          title="NORMALIZED PRICES (BASE 100)"
          height={300}
          isLoading={isPriceLoading}
          isEmpty={!isPriceLoading && normalizedSeries.length === 0}
        >
          <LineChart
            data={normalizedSeries}
            series={normalizedSeriesDef}
            xKey="date"
            height={300}
            showLegend
            yTickFormatter={(v) => v.toFixed(0)}
          />
        </ChartContainer>

        <ChartContainer
          title="30D ROLLING CORRELATION"
          height={300}
          isLoading={isRollingLoading}
          isEmpty={!isRollingLoading && rollingData.length === 0}
        >
          <LineChart
            data={rollingData}
            series={rollingSeriesDef}
            xKey="date"
            height={300}
            showLegend
            yTickFormatter={(v) => v.toFixed(2)}
          />
        </ChartContainer>
      </Section>

      <Section title="PER-EQUITY STATS" className="mt-3">
        <Card className="p-0 overflow-hidden">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-border-subtle text-text-muted">
                <th className="text-left px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  Equity
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  ρ
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  β
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  R²
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  5D Eq / Com
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  21D Diverge
                </th>
                <th className="text-right px-3 py-2 font-semibold uppercase tracking-[0.06em] text-[10px]">
                  Z
                </th>
              </tr>
            </thead>
            <tbody>
              {aggregate.data.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-text-muted">
                    No data for this basket yet.
                  </td>
                </tr>
              ) : (
                aggregate.data.map((p) => (
                  <tr key={p.ticker} className="border-b border-border-subtle">
                    <td className="px-3 py-2 font-medium text-text-primary">{p.ticker}</td>
                    <td className="px-3 py-2 text-right font-mono text-text-primary">
                      {formatNum(p.correlation, 2)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-text-primary">
                      {formatNum(p.beta, 2)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-text-secondary">
                      {Number.isFinite(p.correlation)
                        ? (p.correlation * p.correlation).toFixed(2)
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-text-secondary text-[11px]">
                      {formatPct(p.eq5dRet, 1)} / {formatPct(p.com5dRet, 1)}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <span
                        className={cn(
                          'font-mono',
                          (p.divergence21dPct ?? 0) >= 0 ? 'text-positive' : 'text-negative',
                        )}
                      >
                        {formatPct(p.divergence21dPct, 1)}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-text-primary">
                      {formatNum(p.divergenceZ, 2)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </Card>
      </Section>
    </Section>
  );
}
