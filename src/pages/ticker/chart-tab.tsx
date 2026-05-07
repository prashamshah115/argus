import { useRef, useEffect, useState } from 'react';
import { createChart, type IChartApi, ColorType } from 'lightweight-charts';
import type { OHLCVBar, OHLCVInterval } from '@dataplat/sdk';
import { computeSMA, computeEMA, computeBollingerBands } from '@dataplat/sdk';
import { cn } from '@/lib/utils';

interface ChartTabProps {
  ticker: string | undefined;
  bars: OHLCVBar[];
  interval: OHLCVInterval;
}

const OVERLAYS = [
  { label: 'SMA 20', key: 'sma20', color: '#5b8cff' },
  { label: 'SMA 50', key: 'sma50', color: '#fbbf24' },
  { label: 'SMA 200', key: 'sma200', color: '#e879f9' },
  { label: 'EMA 12', key: 'ema12', color: '#38bdf8' },
  { label: 'BB', key: 'bb', color: '#a78bfa' },
] as const;

type OverlayKey = (typeof OVERLAYS)[number]['key'];

/** Daily, weekly, monthly, and longer aggregations all use date-only times. */
function isDailyOrCoarser(interval: OHLCVInterval): boolean {
  return interval === '1d'
    || interval === '1w'
    || interval === '1mo'
    || interval === '3mo'
    || interval === '1y'
    || interval === '5y'
    || interval === 'max';
}

export function ChartTab({ ticker, bars, interval }: ChartTabProps) {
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
    if (!container || bars.length === 0) return;
    if (chartRef.current) { chartRef.current.remove(); chartRef.current = null; }

    const chart = createChart(container, {
      width: container.clientWidth,
      height: container.clientHeight,
      layout: {
        background: { type: ColorType.Solid, color: '#111318' },
        textColor: '#8b90a0',
        fontFamily: "'JetBrains Mono', monospace",
        fontSize: 11,
      },
      grid: { vertLines: { color: '#1c2028' }, horzLines: { color: '#1c2028' } },
      crosshair: {
        vertLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' },
        horzLine: { color: '#5b8cff', width: 1, style: 2, labelBackgroundColor: '#5b8cff' },
      },
      timeScale: { borderColor: '#252a36', timeVisible: !isDailyOrCoarser(interval), secondsVisible: false },
      rightPriceScale: { borderColor: '#252a36' },
    });
    chartRef.current = chart;

    const toTime = (b: OHLCVBar) =>
      (isDailyOrCoarser(interval)
        ? b.time.slice(0, 10)
        : Math.floor(new Date(b.time).getTime() / 1000)) as import('lightweight-charts').Time;

    const seen = new Set<string | number>();
    const deduped = bars.filter((b) => {
      const t = toTime(b);
      if (seen.has(t as string | number)) return false;
      seen.add(t as string | number);
      return true;
    });

    const candles = chart.addCandlestickSeries({
      upColor: '#34d399', downColor: '#f87171',
      borderDownColor: '#f87171', borderUpColor: '#34d399',
      wickDownColor: '#f87171', wickUpColor: '#34d399',
    });
    candles.setData(deduped.map((b) => ({ time: toTime(b), open: b.open, high: b.high, low: b.low, close: b.close })));

    const vol = chart.addHistogramSeries({ priceFormat: { type: 'volume' }, priceScaleId: 'volume' });
    chart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
    vol.setData(deduped.map((b) => ({
      time: toTime(b),
      value: Number(b.volume),
      color: b.close >= b.open ? 'rgba(52, 211, 153, 0.3)' : 'rgba(248, 113, 113, 0.3)',
    })));

    // Overlays
    const addLine = (data: { time: string; value: number }[], color: string, dash = false) => {
      const s = chart.addLineSeries({ color, lineWidth: 1, lineStyle: dash ? 2 : 0, crosshairMarkerVisible: false, priceLineVisible: false, lastValueVisible: false });
      const dedupSet = new Set<string | number>();
      s.setData(data.filter((d) => {
        const t = toTime({ time: d.time } as OHLCVBar);
        if (dedupSet.has(t as string | number)) return false;
        dedupSet.add(t as string | number);
        return true;
      }).map((d) => ({ time: toTime({ time: d.time } as OHLCVBar), value: d.value })));
    };

    if (activeOverlays.has('sma20')) addLine(computeSMA(bars, 20), '#5b8cff');
    if (activeOverlays.has('sma50')) addLine(computeSMA(bars, 50), '#fbbf24');
    if (activeOverlays.has('sma200')) addLine(computeSMA(bars, 200), '#e879f9');
    if (activeOverlays.has('ema12')) addLine(computeEMA(bars, 12), '#38bdf8', true);
    if (activeOverlays.has('bb')) {
      const bb = computeBollingerBands(bars, 20, 2);
      addLine(bb.map((b) => ({ time: b.time, value: b.upper })), '#a78bfa', true);
      addLine(bb.map((b) => ({ time: b.time, value: b.middle })), '#a78bfa');
      addLine(bb.map((b) => ({ time: b.time, value: b.lower })), '#a78bfa', true);
    }

    chart.timeScale().fitContent();

    const ro = new ResizeObserver((entries) => {
      for (const e of entries) chart.applyOptions({ width: e.contentRect.width, height: e.contentRect.height });
    });
    ro.observe(container);

    return () => { ro.disconnect(); chart.remove(); chartRef.current = null; };
  }, [bars, interval, activeOverlays]);

  if (bars.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-text-muted text-[14px]">
        No data for {ticker}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Overlay buttons */}
      <div className="flex items-center gap-1 px-4 py-1.5 bg-surface-secondary border-b border-border-subtle">
        {OVERLAYS.map((o) => {
          const isActive = activeOverlays.has(o.key);
          return (
            <button
              key={o.key}
              onClick={() => toggleOverlay(o.key)}
              className={cn(
                'px-2 py-0.5 rounded-sm font-mono text-[10px] font-semibold cursor-pointer transition-all duration-[120ms]',
                isActive
                  ? 'text-text-primary'
                  : 'text-text-muted border border-border-default bg-transparent hover:text-text-secondary',
              )}
              style={isActive ? { border: `1px solid ${o.color}`, background: `${o.color}15`, color: o.color } : undefined}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      <div ref={containerRef} className="flex-1 min-h-0" />
    </div>
  );
}
