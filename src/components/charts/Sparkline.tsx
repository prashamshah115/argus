import { useRef, useEffect } from 'react';
import { createChart, ColorType, type IChartApi } from 'lightweight-charts';
import type { MiniBar } from '@dataplat/sdk';

interface SparklineProps {
  data: MiniBar[];
  width?: number;
  height?: number;
  /** Override line color. Defaults to green if up, red if down. */
  color?: string;
}

export function Sparkline({ data, width = 80, height = 28, color }: SparklineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || data.length < 2) return;

    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
    }

    const first = data[0]!.close;
    const last = data.at(-1)!.close;
    const isUp = last >= first;
    const lineColor = color ?? (isUp ? '#34d399' : '#f87171');

    const chart = createChart(container, {
      width,
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: 'transparent',
        attributionLogo: false,
      },
      grid: {
        vertLines: { visible: false },
        horzLines: { visible: false },
      },
      crosshair: {
        vertLine: { visible: false },
        horzLine: { visible: false },
      },
      timeScale: { visible: false },
      rightPriceScale: { visible: false },
      leftPriceScale: { visible: false },
      handleScroll: false,
      handleScale: false,
    });

    chartRef.current = chart;

    const series = chart.addAreaSeries({
      lineColor,
      topColor: lineColor + '20',
      bottomColor: 'transparent',
      lineWidth: 2,
      crosshairMarkerVisible: false,
      priceLineVisible: false,
      lastValueVisible: false,
    });

    // Deduplicate times
    const seen = new Set<string>();
    const cleaned = data.filter((d) => {
      if (seen.has(d.time)) return false;
      seen.add(d.time);
      return true;
    });

    series.setData(
      cleaned.map((d) => ({
        time: d.time as import('lightweight-charts').Time,
        value: d.close,
      })),
    );

    chart.timeScale().fitContent();

    return () => {
      chart.remove();
      chartRef.current = null;
    };
  }, [data, width, height, color]);

  if (data.length < 2) {
    return <div style={{ width, height }} />;
  }

  return <div ref={containerRef} style={{ width, height, overflow: 'hidden' }} />;
}
