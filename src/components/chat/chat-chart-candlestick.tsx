import { useEffect, useRef } from 'react';
import {
  createChart,
  ColorType,
  LineStyle,
  type IChartApi,
  type Time,
} from 'lightweight-charts';
import { CHART_THEME } from '@/lib/chart-theme';

export interface CandlePoint {
  x: string; // YYYY-MM-DD
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

interface HLine {
  price: number;
  label: string;
  color?: string;
  style?: 'solid' | 'dashed';
}

interface VLine {
  x: string | number;
  label: string;
  color?: string;
  style?: 'solid' | 'dashed';
}

interface ChatCandlestickProps {
  data: CandlePoint[];
  height?: number;
  hLines?: HLine[];
  vLines?: VLine[];
}

/**
 * Candlestick chart using lightweight-charts. Mirrors the project's
 * commodity-candlestick component but trimmed for inline chat use:
 * no SMA overlays, no interval toggles, single price + optional volume.
 */
export function ChatChartCandlestick({
  data,
  height = 280,
  hLines,
  vLines,
}: ChatCandlestickProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.length === 0) return;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const chart = createChart(container, {
      width: container.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: CHART_THEME.surface.secondary },
        textColor: CHART_THEME.surface.textSecondary,
        fontFamily: CHART_THEME.fonts.mono,
        fontSize: 11,
      },
      grid: {
        vertLines: { color: CHART_THEME.surface.borderSubtle },
        horzLines: { color: CHART_THEME.surface.borderSubtle },
      },
      crosshair: {
        vertLine: {
          color: CHART_THEME.surface.accent,
          width: 1,
          style: 2,
          labelBackgroundColor: CHART_THEME.surface.accent,
        },
        horzLine: {
          color: CHART_THEME.surface.accent,
          width: 1,
          style: 2,
          labelBackgroundColor: CHART_THEME.surface.accent,
        },
      },
      timeScale: { borderColor: CHART_THEME.surface.borderDefault },
      rightPriceScale: { borderColor: CHART_THEME.surface.borderDefault },
    });
    chartRef.current = chart;

    // Dedupe by x just in case.
    const seen = new Set<string>();
    const deduped = data.filter((p) => {
      const key = p.x.slice(0, 10);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    const candles = chart.addCandlestickSeries({
      upColor: CHART_THEME.semantic.positive,
      downColor: CHART_THEME.semantic.negative,
      borderUpColor: CHART_THEME.semantic.positive,
      borderDownColor: CHART_THEME.semantic.negative,
      wickUpColor: CHART_THEME.semantic.positive,
      wickDownColor: CHART_THEME.semantic.negative,
    });
    candles.setData(
      deduped.map((p) => ({
        time: p.x.slice(0, 10) as Time,
        open: p.open,
        high: p.high,
        low: p.low,
        close: p.close,
      })),
    );

    const hasVolume = deduped.some((p) => typeof p.volume === 'number');
    if (hasVolume) {
      const vol = chart.addHistogramSeries({
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
      });
      chart.priceScale('volume').applyOptions({
        scaleMargins: { top: 0.85, bottom: 0 },
      });
      vol.setData(
        deduped.map((p) => ({
          time: p.x.slice(0, 10) as Time,
          value: Number(p.volume ?? 0),
          color:
            p.close >= p.open
              ? `${CHART_THEME.semantic.positive}4d`
              : `${CHART_THEME.semantic.negative}4d`,
        })),
      );
    }

    // ── Horizontal reference lines (S/R, Fib, target prices, MAs) ──
    if (hLines && hLines.length > 0) {
      const palette = CHART_THEME.series;
      hLines.forEach((h, i) => {
        candles.createPriceLine({
          price: h.price,
          color: h.color ?? palette[i % palette.length]!,
          lineWidth: 1,
          lineStyle: h.style === 'solid' ? LineStyle.Solid : LineStyle.Dashed,
          axisLabelVisible: true,
          title: h.label,
        });
      });
    }

    // ── Vertical event markers (earnings, FOMC, splits) ──
    if (vLines && vLines.length > 0) {
      candles.setMarkers(
        vLines.map((v) => ({
          time: String(v.x).slice(0, 10) as Time,
          position: 'aboveBar',
          color: v.color ?? CHART_THEME.surface.accent,
          shape: 'arrowDown',
          text: v.label,
        })),
      );
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        chart.applyOptions({ width: e.contentRect.width, height });
      }
    });
    ro.observe(container);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [data, height, hLines, vLines]);

  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-text-muted text-[12px]"
        style={{ height }}
      >
        No candle data
      </div>
    );
  }

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
