import { useRef, useEffect, useMemo, useState } from 'react';
import * as d3 from 'd3';
import type { TreemapTicker } from '@dataplat/sdk';
import { formatCurrency, formatLargeNumber } from '@dataplat/sdk';
import { CHART_THEME } from '@/lib/chart-theme';
import { cn } from '@/lib/utils';

interface TooltipState {
  x: number;
  y: number;
  ticker: string;
  companyName: string;
  close: number;
  changePct: number;
  marketCap: number;
  sector: string;
}

interface TreemapHeatmapProps {
  data: TreemapTicker[];
  height: number;
  onTickerClick?: (ticker: string) => void;
}

function heatColor(pct: number): string {
  const clamped = Math.max(-5, Math.min(5, pct));
  const t = (clamped + 5) / 10;
  const scale = d3.scaleLinear<string>()
    .domain([0, 0.3, 0.45, 0.5, 0.55, 0.7, 1])
    .range([
      CHART_THEME.heat.negStrong,
      CHART_THEME.heat.neg,
      CHART_THEME.heat.negLight,
      CHART_THEME.heat.neutral,
      CHART_THEME.heat.posLight,
      CHART_THEME.heat.pos,
      CHART_THEME.heat.posStrong,
    ]);
  return scale(t);
}

export function TreemapHeatmap({ data, height, onTickerClick }: TreemapHeatmapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  const sectors = useMemo(() => {
    const grouped = new Map<string, TreemapTicker[]>();
    for (const t of data) {
      const s = t.sector || 'Other';
      if (!grouped.has(s)) grouped.set(s, []);
      grouped.get(s)!.push(t);
    }
    return {
      name: 'root',
      children: [...grouped.entries()].map(([name, tickers]) => ({
        name,
        children: tickers.map((t) => ({
          name: t.ticker,
          value: Math.max(t.marketCap, 1),
          changePct: t.changePct,
          fullName: t.name,
          close: t.close,
          sector: name,
        })),
      })),
    };
  }, [data]);

  useEffect(() => {
    const container = ref.current;
    const svg = svgRef.current;
    if (!container || !svg || data.length === 0) return;

    const width = container.clientWidth;
    const svgSel = d3.select(svg).attr('width', width).attr('height', height);
    svgSel.selectAll('*').remove();

    const root = d3.hierarchy(sectors)
      .sum((d: any) => d.value ?? 0)
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    d3.treemap<typeof sectors>()
      .size([width, height])
      .paddingInner(2)
      .paddingOuter(2)
      .round(true)(root as any);

    const leaves = (root as any).leaves();
    const g = svgSel.append('g');

    for (const leaf of leaves) {
      const d = leaf.data as any;
      const w = leaf.x1 - leaf.x0;
      const h = leaf.y1 - leaf.y0;
      if (w < 2 || h < 2) continue;

      const group = g.append('g')
        .attr('transform', `translate(${leaf.x0},${leaf.y0})`)
        .style('cursor', 'pointer')
        .on('click', () => onTickerClick?.(d.name))
        .on('mousemove', (event: MouseEvent) => {
          const [mx, my] = d3.pointer(event, container);
          setTooltip({
            x: mx + 14,
            y: my - 10,
            ticker: d.name as string,
            companyName: (d.fullName ?? '') as string,
            close: (d.close ?? 0) as number,
            changePct: (d.changePct ?? 0) as number,
            marketCap: (d.value ?? 0) as number,
            sector: (d.sector ?? '') as string,
          });
        })
        .on('mouseleave', () => setTooltip(null));

      group.append('rect')
        .attr('width', w)
        .attr('height', h)
        .attr('fill', heatColor(d.changePct ?? 0))
        .attr('rx', 2);

      if (w > 36 && h > 20) {
        group.append('text')
          .attr('x', 4).attr('y', 13)
          .attr('fill', CHART_THEME.surface.textPrimary)
          .attr('font-size', w > 70 ? '11px' : '9px')
          .attr('font-weight', '700')
          .attr('font-family', CHART_THEME.fonts.mono)
          .text(d.name);
      }

      if (w > 50 && h > 34) {
        const pct = d.changePct ?? 0;
        group.append('text')
          .attr('x', 4).attr('y', 28)
          .attr('fill', CHART_THEME.surface.textPrimary)
          .attr('font-size', w > 80 ? '14px' : '11px')
          .attr('font-weight', '600')
          .attr('font-family', CHART_THEME.fonts.mono)
          .attr('opacity', 0.9)
          .text(`${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`);
      }

      if (w > 80 && h > 48) {
        group.append('text')
          .attr('x', 4).attr('y', 42)
          .attr('fill', CHART_THEME.surface.textSecondary)
          .attr('font-size', '9px')
          .attr('font-family', CHART_THEME.fonts.sans)
          .text((d.fullName ?? '').slice(0, Math.floor(w / 6)));
      }
    }
  }, [data, height, sectors, onTickerClick]);

  return (
    <div ref={ref} className="w-full relative">
      <svg ref={svgRef} />
      {tooltip !== null && (
        <div
          className="absolute pointer-events-none z-50 rounded-lg border border-border-subtle bg-surface-tertiary px-3 py-2.5 min-w-[180px] max-w-[240px]"
          style={{ left: tooltip.x, top: tooltip.y }}
        >
          <div className="flex items-baseline gap-2 mb-1">
            <span className="font-mono text-[13px] font-bold text-text-primary">
              {tooltip.ticker}
            </span>
            <span
              className={cn(
                'font-mono text-[12px] font-semibold',
                tooltip.changePct >= 0 ? 'text-positive' : 'text-negative',
              )}
            >
              {tooltip.changePct >= 0 ? '+' : ''}{tooltip.changePct.toFixed(2)}%
            </span>
          </div>
          <div className="text-[11px] text-text-muted mb-2 truncate">
            {tooltip.companyName}
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-[12px] text-text-secondary">
              {formatCurrency(tooltip.close)}
            </span>
            <span className="font-mono text-[11px] text-text-muted">
              {formatLargeNumber(tooltip.marketCap)}
            </span>
          </div>
          <div className="text-[10px] uppercase tracking-[0.06em] text-text-muted mt-1.5">
            {tooltip.sector}
          </div>
        </div>
      )}
    </div>
  );
}
