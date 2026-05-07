import { useMemo } from 'react';
import { CHART_THEME } from '@/lib/chart-theme';

export interface HeatPoint {
  x: string; // column label
  y: string; // row label
  value: number;
}

interface ChatHeatmapProps {
  data: HeatPoint[];
  yLabel?: string;
  xLabel?: string;
}

interface Grid {
  cols: string[];
  rows: string[];
  cells: Map<string, number>; // key = `${row}|${col}`
  min: number;
  max: number;
}

function buildGrid(data: HeatPoint[]): Grid {
  const colsSet: string[] = [];
  const rowsSet: string[] = [];
  const seenCol = new Set<string>();
  const seenRow = new Set<string>();
  const cells = new Map<string, number>();
  let min = Infinity;
  let max = -Infinity;
  for (const p of data) {
    if (!seenCol.has(p.x)) {
      seenCol.add(p.x);
      colsSet.push(p.x);
    }
    if (!seenRow.has(p.y)) {
      seenRow.add(p.y);
      rowsSet.push(p.y);
    }
    cells.set(`${p.y}|${p.x}`, p.value);
    if (p.value < min) min = p.value;
    if (p.value > max) max = p.value;
  }
  return { cols: colsSet, rows: rowsSet, cells, min, max };
}

/**
 * Map a value to a heat color. Diverging (red/neutral/green) when the data
 * straddles zero, otherwise sequential blue→red.
 */
function colorFor(value: number, min: number, max: number): string {
  const isDiverging = min < 0 && max > 0;
  if (isDiverging) {
    if (value === 0) return CHART_THEME.heat.neutral;
    if (value > 0) {
      const t = max === 0 ? 0 : value / max;
      if (t > 0.66) return CHART_THEME.heat.posStrong;
      if (t > 0.33) return CHART_THEME.heat.pos;
      return CHART_THEME.heat.posLight;
    }
    const t = min === 0 ? 0 : value / min; // value/min flips negative to positive 0..1
    if (t > 0.66) return CHART_THEME.heat.negStrong;
    if (t > 0.33) return CHART_THEME.heat.neg;
    return CHART_THEME.heat.negLight;
  }
  // Sequential: scale across the full range with the green ramp.
  const span = max - min;
  if (span === 0) return CHART_THEME.heat.neutral;
  const t = (value - min) / span;
  if (t > 0.83) return CHART_THEME.heat.posStrong;
  if (t > 0.66) return CHART_THEME.heat.pos;
  if (t > 0.5) return CHART_THEME.heat.posLight;
  if (t > 0.33) return CHART_THEME.heat.neutral;
  if (t > 0.16) return CHART_THEME.heat.negLight;
  return CHART_THEME.heat.neg;
}

/** Black or white text depending on the cell color brightness. */
function textColorFor(bg: string): string {
  // Quick parse #rrggbb
  const m = /^#?([0-9a-f]{6})$/i.exec(bg);
  if (!m) return '#fff';
  const hex = m[1]!;
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.55 ? '#0a0b0e' : '#e8eaf0';
}

function formatCell(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1000) return value.toFixed(0);
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

export function ChatChartHeatmap({ data, xLabel, yLabel }: ChatHeatmapProps) {
  const grid = useMemo(() => buildGrid(data), [data]);

  if (grid.rows.length === 0 || grid.cols.length === 0) {
    return (
      <div className="text-[11px] text-text-muted">Empty heatmap data</div>
    );
  }

  return (
    <div className="space-y-1">
      <div className="overflow-x-auto">
        <table className="border-separate" style={{ borderSpacing: '2px' }}>
          <thead>
            <tr>
              <th className="bg-transparent" />
              {grid.cols.map((c) => (
                <th
                  key={c}
                  className="px-2 py-1 text-[10px] font-mono text-text-muted text-center font-normal whitespace-nowrap"
                >
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((r) => (
              <tr key={r}>
                <td className="px-2 py-1 text-[10px] font-mono text-text-muted text-right whitespace-nowrap">
                  {r}
                </td>
                {grid.cols.map((c) => {
                  const v = grid.cells.get(`${r}|${c}`);
                  if (v === undefined) {
                    return (
                      <td
                        key={c}
                        className="rounded-sm bg-surface-tertiary text-center"
                        style={{ minWidth: 44, height: 28 }}
                      />
                    );
                  }
                  const bg = colorFor(v, grid.min, grid.max);
                  return (
                    <td
                      key={c}
                      title={`${r} · ${c}: ${v}`}
                      className="rounded-sm text-center text-[10px] font-mono font-semibold"
                      style={{
                        backgroundColor: bg,
                        color: textColorFor(bg),
                        minWidth: 44,
                        height: 28,
                        padding: '0 6px',
                      }}
                    >
                      {formatCell(v)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(xLabel || yLabel) && (
        <div className="flex justify-between text-[10px] uppercase tracking-[0.06em] text-text-muted">
          <span>{yLabel ?? ''}</span>
          <span>{xLabel ?? ''}</span>
        </div>
      )}
    </div>
  );
}
