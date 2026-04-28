import { useQuery } from '@tanstack/react-query';
import type { CommodityOHLCVInterval } from '@dataplat/sdk';
import {
  getCommodityLatest,
  getEnergySpotLatest,
  getEnergySpotPrices,
  getCommodityOHLCV,
  getCommodityOHLCVMulti,
  getCommodityReturns,
  getBrentWTISpread,
  getPetroleumWeekly,
  getPetroleumStocksVs5Yr,
  getOPECShare,
  getPersianGulfDependency,
  getCommodityOHLCVInterval,
  getCommodityLatestReturns,
  getCommodityCorrelationMatrix,
  getCrossAssetCorrelation,
  getRollingCorrelation,
  getCommodityMovers,
  getCommodityVolatility,
  getCommoditySpreads,
  getCommoditySeasonality,
  getCommodityRatios,
} from '@/lib/sdk';

export function useCommodityLatest() {
  return useQuery({
    queryKey: ['commodity-latest'],
    queryFn: () => getCommodityLatest(),
    staleTime: 60_000,
  });
}

export function useEnergySpotLatest() {
  return useQuery({
    queryKey: ['energy-spot-latest'],
    queryFn: () => getEnergySpotLatest(),
    staleTime: 300_000, // 5 minutes
  });
}

export function useEnergySpotPrices(start?: string) {
  return useQuery({
    queryKey: ['energy-spot', start],
    queryFn: () => getEnergySpotPrices({ start }),
    staleTime: 300_000, // 5 minutes
  });
}

export function useBrentWTISpread(start?: string) {
  return useQuery({
    queryKey: ['brent-wti', start],
    queryFn: () => getBrentWTISpread({ start }),
    staleTime: 300_000, // 5 minutes
  });
}

export function usePetroleumWeekly(start?: string) {
  return useQuery({
    queryKey: ['petroleum-weekly', start],
    queryFn: () => getPetroleumWeekly({ start }),
    staleTime: 300_000, // 5 minutes
  });
}

export function usePetroleumStocksVs5Yr() {
  return useQuery({
    queryKey: ['petroleum-stocks-5yr'],
    queryFn: () => getPetroleumStocksVs5Yr(),
    staleTime: 300_000, // 5 minutes
  });
}

export function useOPECShare(start?: string) {
  return useQuery({
    queryKey: ['opec-share', start],
    queryFn: () => getOPECShare({ start }),
    staleTime: 300_000, // 5 minutes
  });
}

export function usePersianGulfDependency(start?: string) {
  return useQuery({
    queryKey: ['gulf-dep', start],
    queryFn: () => getPersianGulfDependency({ start }),
    staleTime: 300_000, // 5 minutes
  });
}

export function useCommodityOHLCV(ticker: string, start?: string) {
  return useQuery({
    queryKey: ['commodity-ohlcv', ticker, start],
    queryFn: () => getCommodityOHLCV(ticker, { start }),
    staleTime: 60_000,
  });
}

export function useCommodityReturns(ticker: string, start?: string) {
  return useQuery({
    queryKey: ['commodity-returns', ticker, start],
    queryFn: () => getCommodityReturns(ticker, { start }),
    staleTime: 60_000,
  });
}

export function useCommodityOHLCVMulti(tickers: string[], start?: string) {
  return useQuery({
    queryKey: ['commodity-ohlcv-multi', tickers.join(','), start],
    queryFn: () => getCommodityOHLCVMulti(tickers, { start }),
    staleTime: 60_000,
    enabled: tickers.length > 0,
  });
}

export function useCommodityOHLCVInterval(
  ticker: string,
  interval: CommodityOHLCVInterval,
  start?: string,
) {
  return useQuery({
    queryKey: ['commodity-ohlcv-interval', ticker, interval, start],
    queryFn: () => getCommodityOHLCVInterval(ticker, interval, { start }),
    staleTime: 60_000,
    enabled: !!ticker,
  });
}

export function useCommodityLatestReturns() {
  return useQuery({
    queryKey: ['commodity-latest-returns'],
    queryFn: () => getCommodityLatestReturns(),
    staleTime: 60_000,
  });
}

export function useCommodityCorrelationMatrix(tickers?: string[], days = 180) {
  return useQuery({
    queryKey: ['commodity-correlation', tickers?.join(',') ?? 'all', days],
    queryFn: () => getCommodityCorrelationMatrix(tickers, days),
    staleTime: 300_000, // 5 minutes — correlation doesn't change frequently
  });
}

export function useCrossAssetCorrelation(
  commodityTickers: string[],
  equityTickers: string[],
  days = 180,
) {
  return useQuery({
    queryKey: [
      'cross-asset-correlation',
      commodityTickers.join(','),
      equityTickers.join(','),
      days,
    ],
    queryFn: () => getCrossAssetCorrelation(commodityTickers, equityTickers, days),
    staleTime: 300_000, // 5 minutes — correlation doesn't change frequently
    enabled: commodityTickers.length > 0 && equityTickers.length > 0,
  });
}

export function useRollingCorrelation(
  tickerA: string | undefined,
  tickerB: string | undefined,
  windowDays = 30,
  lookbackDays = 730,
) {
  return useQuery({
    queryKey: ['rolling-correlation', tickerA, tickerB, windowDays, lookbackDays],
    queryFn: () => getRollingCorrelation(tickerA!, tickerB!, windowDays, lookbackDays),
    staleTime: 300_000, // 5 minutes
    enabled: !!tickerA && !!tickerB && tickerA !== tickerB,
  });
}

export function useCommodityMovers(limit = 5) {
  return useQuery({
    queryKey: ['commodity-movers', limit],
    queryFn: () => getCommodityMovers(limit),
    staleTime: 60_000, // 1 minute
  });
}

export function useCommodityVolatility(days = 30) {
  return useQuery({
    queryKey: ['commodity-volatility', days],
    queryFn: () => getCommodityVolatility(days),
    staleTime: 300_000, // 5 minutes
  });
}

export function useCommoditySpreads(days = 90) {
  return useQuery({
    queryKey: ['commodity-spreads', days],
    queryFn: () => getCommoditySpreads(days),
    staleTime: 300_000, // 5 minutes
  });
}

export function useCommoditySeasonality(ticker: string | undefined, years = 10) {
  return useQuery({
    queryKey: ['commodity-seasonality', ticker, years],
    queryFn: () => getCommoditySeasonality(ticker!, years),
    staleTime: 300_000, // 5 minutes
    enabled: !!ticker,
  });
}

export function useCommodityRatios(lookbackDays = 730) {
  return useQuery({
    queryKey: ['commodity-ratios', lookbackDays],
    queryFn: () => getCommodityRatios(lookbackDays),
    staleTime: 300_000, // 5 minutes
  });
}