import { useQuery } from '@tanstack/react-query';
import { getOHLCVMulti, getLatestPrices, getCorrelationMatrix } from '@/lib/sdk';
import type { OHLCVBar, LatestPrice, CorrelationPair } from '@dataplat/sdk';

interface CompareData {
  chartData: Record<string, OHLCVBar[]>;
  prices: LatestPrice[];
  correlation: CorrelationPair[];
}

export function useCompareData(tickers: string[], periodDays: number) {
  const start = new Date(Date.now() - periodDays * 86400000).toISOString().slice(0, 10);

  return useQuery<CompareData>({
    queryKey: ['compare', ...tickers.slice().sort(), periodDays],
    queryFn: async () => {
      const [bars, prices, correlation] = await Promise.all([
        getOHLCVMulti({ tickers, interval: '1d', start }),
        getLatestPrices(tickers),
        getCorrelationMatrix(tickers, periodDays),
      ]);

      const chartData: Record<string, OHLCVBar[]> = {};
      for (const bar of bars) {
        if (!chartData[bar.ticker]) chartData[bar.ticker] = [];
        chartData[bar.ticker]!.push(bar);
      }

      return { chartData, prices, correlation };
    },
    staleTime: 60_000,
    enabled: tickers.length > 0,
  });
}
