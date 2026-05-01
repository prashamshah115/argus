import { useMemo, useState } from 'react';
import { ArrowUpDown } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { heatColor } from '@/components/data/heat-cell';
import { MissingCell } from './missing-cell';
import {
  SECTOR_SPDRS,
  ROTATION_WINDOWS,
  type WindowLabel,
  type RotationData,
  type SectorRank,
} from '@/hooks/use-rotation-data';
import { cn } from '@/lib/utils';

interface SectorHeatmapProps {
  data: RotationData;
}

type SortKey = 'rank' | 'avg' | WindowLabel;

function bgFromReturn(pct: number): string {
  const intensity = Math.min(Math.abs(pct) / 8, 1) * 0.6;
  return `color-mix(in srgb, ${heatColor(pct)} ${Math.round(intensity * 100)}%, transparent)`;
}

function fmtPct(v: number): string {
  return `${v >= 0 ? '+' : ''}${v.toFixed(2)}%`;
}

export function SectorHeatmap({ data }: SectorHeatmapProps) {
  const [sortKey, setSortKey] = useState<SortKey>('avg');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const benchmark = data.benchmarkReturns;

  const allMagnitudes = useMemo(() => {
    const vals: number[] = [];
    for (const r of data.sectorRanks) {
      for (const w of ROTATION_WINDOWS) {
        const sectorR = r.windows.get(w.label as WindowLabel);
        const benchR = benchmark.get(w.label as WindowLabel);
        if (sectorR != null && benchR != null) vals.push(Math.abs(sectorR - benchR));
      }
    }
    return vals;
  }, [data.sectorRanks, benchmark]);

  const maxMagnitude = Math.max(8, ...allMagnitudes);

  // Build sortable rows including missing-data sectors as null entries
  const orderedTickers = useMemo<{ ticker: string; rank: SectorRank | null; def: typeof SECTOR_SPDRS[number] }[]>(() => {
    const byTicker = new Map(data.sectorRanks.map((r) => [r.ticker, r]));
    const all = SECTOR_SPDRS.map((s) => ({ ticker: s.ticker, rank: byTicker.get(s.ticker) ?? null, def: s }));

    const populated = all.filter((r) => r.rank != null);
    const missing = all.filter((r) => r.rank == null);

    populated.sort((a, b) => {
      const dir = sortDir === 'asc' ? 1 : -1;
      if (sortKey === 'rank') return ((a.rank!.rank - b.rank!.rank)) * dir;
      if (sortKey === 'avg') return ((a.rank!.avgExcess - b.rank!.avgExcess)) * dir;
      const aV = (a.rank!.windows.get(sortKey) ?? -Infinity) - (benchmark.get(sortKey) ?? 0);
      const bV = (b.rank!.windows.get(sortKey) ?? -Infinity) - (benchmark.get(sortKey) ?? 0);
      return (aV - bV) * dir;
    });

    return [...populated, ...missing];
  }, [data.sectorRanks, sortKey, sortDir, benchmark]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir(key === 'rank' ? 'asc' : 'desc'); }
  }

  // Split rendering into cyclical / defensive groups
  const cyclical = orderedTickers.filter((r) => r.def.gics === 'cyclical');
  const defensive = orderedTickers.filter((r) => r.def.gics === 'defensive');

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <CardTitle>Sector Leaderboard · 11 SPDRs · excess return vs SPY</CardTitle>
        <div className="flex items-center gap-3 font-mono text-[10px] text-text-muted">
          <span className="flex items-center gap-1">
            <span className="inline-block size-2 rounded-sm" style={{ background: 'var(--color-heat-pos-strong)' }} />
            outperform
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2 rounded-sm" style={{ background: 'var(--color-heat-neg-strong)' }} />
            underperform
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full" style={{ borderCollapse: 'separate', borderSpacing: '4px 3px' }}>
          <thead>
            <tr>
              <SortHeader label="#" sortKey="rank" current={sortKey} dir={sortDir} onClick={handleSort} className="w-[28px] text-left" />
              <th className="px-2 text-left text-[10px] font-semibold uppercase tracking-wider text-text-muted">Sector</th>
              {ROTATION_WINDOWS.map((w) => (
                <SortHeader
                  key={w.label}
                  label={w.label}
                  sortKey={w.label as WindowLabel}
                  current={sortKey}
                  dir={sortDir}
                  onClick={handleSort}
                  className="w-[88px] text-right"
                />
              ))}
              <SortHeader label="avg excess" sortKey="avg" current={sortKey} dir={sortDir} onClick={handleSort} className="w-[140px] text-right" />
            </tr>
          </thead>
          <tbody>
            {cyclical.length > 0 && (
              <SectorGroup
                groupLabel="CYCLICAL"
                groupColor="var(--color-chart-1)"
                rows={cyclical}
                benchmark={benchmark}
                bgFromReturn={bgFromReturn}
                maxMagnitude={maxMagnitude}
              />
            )}
            {defensive.length > 0 && (
              <SectorGroup
                groupLabel="DEFENSIVE"
                groupColor="var(--color-chart-2)"
                rows={defensive}
                benchmark={benchmark}
                bgFromReturn={bgFromReturn}
                maxMagnitude={maxMagnitude}
              />
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

interface SortHeaderProps {
  label: string;
  sortKey: SortKey;
  current: SortKey;
  dir: 'asc' | 'desc';
  onClick: (k: SortKey) => void;
  className?: string;
}

function SortHeader({ label, sortKey, current, dir, onClick, className }: SortHeaderProps) {
  const active = sortKey === current;
  return (
    <th className={cn('px-2 text-[10px] font-semibold uppercase tracking-wider', className)}>
      <button
        type="button"
        onClick={() => onClick(sortKey)}
        className={cn(
          'inline-flex items-center gap-1 transition-colors',
          active ? 'text-text-primary' : 'text-text-muted hover:text-text-secondary',
        )}
      >
        {label}
        {active ? (
          <span className="font-mono">{dir === 'asc' ? '↑' : '↓'}</span>
        ) : (
          <ArrowUpDown size={9} strokeWidth={1.8} className="opacity-50" />
        )}
      </button>
    </th>
  );
}

interface SectorGroupProps {
  groupLabel: string;
  groupColor: string;
  rows: { ticker: string; rank: SectorRank | null; def: typeof SECTOR_SPDRS[number] }[];
  benchmark: Map<WindowLabel, number>;
  bgFromReturn: (pct: number) => string;
  maxMagnitude: number;
}

function SectorGroup({ groupLabel, groupColor, rows, benchmark, bgFromReturn, maxMagnitude }: SectorGroupProps) {
  return (
    <>
      <tr>
        <td colSpan={ROTATION_WINDOWS.length + 3} className="pt-2 pb-1">
          <div className="flex items-center gap-2">
            <span className="inline-block h-px flex-1" style={{ background: 'var(--color-border-subtle)' }} />
            <span
              className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: groupColor }}
            >
              {groupLabel}
            </span>
            <span className="inline-block h-px w-6" style={{ background: 'var(--color-border-subtle)' }} />
          </div>
        </td>
      </tr>
      {rows.map((row) => (
        <SectorRow
          key={row.ticker}
          ticker={row.ticker}
          name={row.def.name}
          rank={row.rank}
          benchmark={benchmark}
          bgFromReturn={bgFromReturn}
          maxMagnitude={maxMagnitude}
        />
      ))}
    </>
  );
}

interface SectorRowProps {
  ticker: string;
  name: string;
  rank: SectorRank | null;
  benchmark: Map<WindowLabel, number>;
  bgFromReturn: (pct: number) => string;
  maxMagnitude: number;
}

function SectorRow({ ticker, name, rank, benchmark, bgFromReturn, maxMagnitude }: SectorRowProps) {
  if (!rank) {
    return (
      <tr className="opacity-50">
        <td className="px-2 font-mono text-[11px] text-text-muted">—</td>
        <td className="px-2 py-0.5">
          <span className="font-mono text-[12px] font-semibold text-text-muted">{ticker}</span>
          <span className="ml-2 text-[12px] text-text-muted">{name}</span>
        </td>
        {ROTATION_WINDOWS.map((w) => (
          <td key={w.label} className="px-1 py-0.5">
            <MissingCell ticker={ticker} reason="not in ohlcv_daily_mv" height={26} />
          </td>
        ))}
        <td className="px-2">
          <MissingCell reason="awaiting data" height={26} />
        </td>
      </tr>
    );
  }

  const avgBarWidth = Math.min(Math.abs(rank.avgExcess) / 10, 1) * 100;
  const avgColor = rank.avgExcess >= 0 ? 'var(--color-positive)' : 'var(--color-negative)';

  return (
    <tr>
      <td className="px-2 font-mono text-[11px] tabular-nums text-text-muted">
        #{rank.rank}
      </td>
      <td className="px-2 py-0.5 whitespace-nowrap">
        <span className="font-mono text-[12px] font-semibold text-text-primary">{ticker}</span>
        <span className="ml-2 text-[12px] text-text-secondary">{name}</span>
      </td>
      {ROTATION_WINDOWS.map((w) => {
        const sectorR = rank.windows.get(w.label as WindowLabel);
        const benchR = benchmark.get(w.label as WindowLabel);
        if (sectorR == null) {
          return (
            <td key={w.label} className="px-1 py-0.5">
              <MissingCell ticker={ticker} height={26} />
            </td>
          );
        }
        const excess = benchR != null ? sectorR - benchR : sectorR;
        const opacity = Math.min(Math.abs(excess) / maxMagnitude, 1) * 0.6 + 0.05;
        return (
          <td
            key={w.label}
            className="rounded-md px-2 py-1 text-right font-mono text-[12px] tabular-nums text-text-primary"
            style={{
              background: `color-mix(in srgb, ${heatColor(excess)} ${Math.round(opacity * 100)}%, transparent)`,
            }}
            title={`${ticker} ${w.label}: absolute ${fmtPct(sectorR)}, SPY ${benchR != null ? fmtPct(benchR) : 'n/a'}, excess ${fmtPct(excess)}`}
          >
            {fmtPct(excess)}
          </td>
        );
      })}
      {/* avg excess column with bar */}
      <td className="px-2">
        <div className="flex items-center gap-2">
          <div className="relative h-1.5 flex-1 rounded-full bg-surface-tertiary">
            <div className="absolute inset-y-0 left-1/2 w-px bg-border-default/60" />
            <div
              className="absolute inset-y-0 rounded-full"
              style={{
                background: avgColor,
                width: `${avgBarWidth / 2}%`,
                ...(rank.avgExcess >= 0 ? { left: '50%' } : { right: '50%' }),
              }}
            />
          </div>
          <span
            className="w-[56px] text-right font-mono text-[12px] font-semibold tabular-nums"
            style={{ color: avgColor }}
          >
            {fmtPct(rank.avgExcess)}
          </span>
        </div>
      </td>
    </tr>
  );
}
