import { useRef, useEffect, useState } from 'react';
import { createChart, type IChartApi, ColorType } from 'lightweight-charts';
import type { CommodityOHLCV } from '@dataplat/sdk';
import { cn } from '@/lib/utils';

// ── Types ──────────────────────────────────────────────────────────

/** Available intervals for commodity OHLCV data */
export type CommodityOHLCVInterval =
  | '15m' | '30m' | '1h' | '2h' | '4h'  // Intraday
  | '1d' | '1wk' | '1mo' | '1q' | '1yr'; // Daily+

/** Re-export for convenience - uses SDK type directly */
export type CommodityOHLCVBar = CommodityOHLCV;

// ── SMA Overlay Config ─────────────────────────────────────────────

const OVERLAYS = [
  { label: 'SMA 20', key: 'sma20', period: 20, color: '#5b8cff' },
  { label: 'SMA 50', key: 'sma50', period: 50, color: '#fbbf24' },
  { label: 'SMA 200', key: 'sma200', period: 200, color: '#e879f9' },
] as const;

type OverlayKey = (typeof OVERLAYS)[number]['key'];

// ── Props ──────────────────────────────────────────────────────────

interface CommodityCandlestickProps {
  ticker: string;
  data: CommodityOHLCV[];
  interval?: CommodityOHLCVInterval;
  height: number;
}

// ── Helpers ────────────────────────────────────────────────────────

const INTRADAY_INTERVALS: CommodityOHLCVInterval[] = ['15m', '30m', '1h', '2h', '4h'];

function isIntraday(interval: CommodityOHLCVInterval): boolean {
  return INTRADAY_INTERVALS.includes(interval);
}

/** Convert ISO time to lightweight-charts Time type */
/** Get the time field from bar (supports both 'date' and 'time' fields) */
function getBarTime(bar: CommodityOHLCV): string {
  // SDK uses 'date', but future intraday data may use 'time'
  return (bar as { time?: string }).time ?? bar.date;
}

function toChartTime(
  bar: CommodityOHLCV,
  interval: CommodityOHLCVInterval,
): import('lightweight-charts').Time {
  const time = getBarTime(bar);
  if (isIntraday(interval)) {
    // Intraday: convert ISO timestamp to Unix seconds
    return Math.floor(new Date(time).getTime() / 1000) as import('lightweight-charts').Time;
  }
  // Daily+: use date string directly (YYYY-MM-DD)
  return time.slice(0, 10) as import('lightweight-charts').Time;
}

/** Compute simple moving average from commodity bars */
function computeCommoditySMA(
  bars: CommodityOHLCV[],
  period: number,
): { bar: CommodityOHLCV; value: number }[] {
  if (bars.length < period) return [];

  const result: { bar: CommodityOHLCV; value: number }[] = [];
  for (let i = period - 1; i < bars.length; i++) {
    let sum = 0;
    for (let j = i - period + 1; j <= i; j++) {
      sum += bars[j]!.close;
    }
    result.push({ bar: bars[i]!, value: sum / period });
  }
  return result;
}

// ── Component ──────────────────────────────────────────────────────

export function CommodityCandlestick({
  ticker,
  data,
  interval = '1d',
  height,
}: CommodityCandlestickProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [activeOverlays, setActiveOverlays] = useState<Set<OverlayKey>>(new Set());

  function toggleOverlay(key: OverlayKey) {
    setActiveOverlays((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.length === 0) return;

    // Cleanup existing chart
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    // Create chart
    const chart = createChart(container, {
      width: container.clientWidth,
      height: height - 40, // Account for overlay buttons
      layout: {
        background: { type: ColorType.Solid, color: '#111318' },
        textColor: '#8b90a0',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: '#1c2028' },
        horzLines: { color: '#1c2028' },
      },
      crosshair: {
        vertLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' },
        horzLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' },
      },
      timeScale: {
        borderColor: '#252a36',
        timeVisible: isIntraday(interval),
        secondsVisible: false,
      },
      rightPriceScale: { borderColor: '#252a36' },
    });
    chartRef.current = chart;

    // Deduplicate bars by time
    const seen = new Set<string | number>();
    const deduped = data.filter((bar) => {
      const t = toChartTime(bar, interval);
      if (seen.has(t as string | number)) return false;
      seen.add(t as string | number);
      return true;
    });

    // Add candlestick series
    const candles = chart.addCandlestickSeries({
      upColor: '#34d399',
      downColor: '#f87171',
      borderDownColor: '#f87171',
      borderUpColor: '#34d399',
      wickDownColor: '#f87171',
      wickUpColor: '#34d399',
    });
    candles.setData(
      deduped.map((bar) => ({
        time: toChartTime(bar, interval),
        open: Number(bar.open),
        high: Number(bar.high),
        low: Number(bar.low),
        close: Number(bar.close),
      })),
    );

    // Add volume histogram
    const vol = chart.addHistogramSeries({
      priceFormat: { type: 'volume' },
      priceScaleId: 'volume',
    });
    chart.priceScale('volume').applyOptions({
      scaleMargins: { top: 0.85, bottom: 0 },
    });
    vol.setData(
      deduped.map((bar) => ({
        time: toChartTime(bar, interval),
        value: Number(bar.volume),
        color: Number(bar.close) >= Number(bar.open) ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)',
      })),
    );

    // Add SMA overlay lines
    const addSMALine = (smaData: { bar: CommodityOHLCV; value: number }[], color: string) => {
      const series = chart.addLineSeries({
        color,
        lineWidth: 1,
        crosshairMarkerVisible: false,
        priceLineVisible: false,
        lastValueVisible: false,
      });

      // Deduplicate SMA data
      const smaSet = new Set<string | number>();
      series.setData(
        smaData
          .filter((d) => {
            const t = toChartTime(d.bar, interval);
            if (smaSet.has(t as string | number)) return false;
            smaSet.add(t as string | number);
            return true;
          })
          .map((d) => ({
            time: toChartTime(d.bar, interval),
            value: d.value,
          })),
      );
    };

    // Compute and add active overlays
    for (const overlay of OVERLAYS) {
      if (activeOverlays.has(overlay.key)) {
        const smaData = computeCommoditySMA(data, overlay.period);
        addSMALine(smaData, overlay.color);
      }
    }

    // Fit content
    chart.timeScale().fitContent();

    // Handle resize
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        chart.applyOptions({
          width: e.contentRect.width,
          height: e.contentRect.height,
        });
      }
    });
    ro.observe(container);

    // Cleanup
    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [data, interval, height, activeOverlays]);

  // Empty state
  if (data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-text-muted text-[14px]"
        style={{ height }}
      >
        No data for {ticker}
      </div>
    );
  }

  return (
    <div className="flex flex-col" style={{ height }}>
      {/* SMA Overlay toggles */}
      <div className="flex items-center gap-1 px-4 py-1.5 bg-surface-secondary border-b border-border-subtle">
        {OVERLAYS.map((o) => {
          const isActive = activeOverlays.has(o.key);
          return (
            <button
              key={o.key}
              onClick={() => toggleOverlay(o.key)}
              aria-label={`Toggle ${o.label}`}
              className={cn(
                'px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold cursor-pointer transition-all duration-[120ms]',
                isActive
                  ? 'text-text-primary'
                  : 'text-text-muted border border-border-default bg-transparent hover:text-text-secondary',
              )}
              style={
                isActive
                  ? { border: `1px solid ${o.color}`, background: `${o.color}15`, color: o.color }
                  : undefined
              }
            >
              {o.label}
            </button>
          );
        })}
      </div>

      {/* Chart container */}
      <div ref={containerRef} className="flex-1 min-h-0" />
    </div>
  );
}
