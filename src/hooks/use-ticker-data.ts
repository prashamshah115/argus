import { useQuery } from '@tanstack/react-query';
import {
  getOHLCV,
  getTicker,
  getFinancials,
  getDividends,
  getSplits,
} from '@/lib/sdk';
import type { OHLCVInterval } from '@dataplat/sdk';

function defaultStart(interval: OHLCVInterval): string | undefined {
  const now = new Date();
  switch (interval) {
    case '1m':  now.setDate(now.getDate() - 3); break;
    case '5m':  now.setDate(now.getDate() - 7); break;
    case '15m': now.setDate(now.getDate() - 14); break;
    case '1h':  now.setMonth(now.getMonth() - 2); break;
    // Daily and weekly: pull 30 years of history (FMP backfills go to ~1996).
    case '1d':  now.setFullYear(now.getFullYear() - 30); break;
    case '1w':  now.setFullYear(now.getFullYear() - 30); break;
    case '1mo': now.setFullYear(now.getFullYear() - 30); break;
    case '3mo': now.setFullYear(now.getFullYear() - 30); break;
    case '1y':  now.setFullYear(now.getFullYear() - 30); break;
    // 5y and max: no start filter — server returns all available history.
    case '5y':  return undefined;
    case 'max': return undefined;
  }
  return now.toISOString().slice(0, 10);
}

export function useTickerOHLCV(ticker: string | undefined, interval: OHLCVInterval) {
  return useQuery({
    queryKey: ['ticker-ohlcv', ticker, interval],
    queryFn: () => getOHLCV({ ticker: ticker!, interval, start: defaultStart(interval) }),
    staleTime: 60_000,
    enabled: !!ticker,
  });
}

export function useTickerInfo(ticker: string | undefined) {
  return useQuery({
    queryKey: ['ticker-info', ticker],
    queryFn: () => getTicker(ticker!),
    staleTime: 300_000,
    enabled: !!ticker,
  });
}

export function useTickerFinancials(ticker: string | undefined) {
  return useQuery({
    queryKey: ['ticker-financials', ticker],
    queryFn: () => getFinancials({ ticker: ticker!, limit: 40 }),
    staleTime: 300_000,
    enabled: !!ticker,
  });
}

export function useTickerDividends(ticker: string | undefined) {
  return useQuery({
    queryKey: ['ticker-dividends', ticker],
    queryFn: () => getDividends(ticker!),
    staleTime: 300_000,
    enabled: !!ticker,
  });
}

export function useTickerSplits(ticker: string | undefined) {
  return useQuery({
    queryKey: ['ticker-splits', ticker],
    queryFn: () => getSplits(ticker!),
    staleTime: 300_000,
    enabled: !!ticker,
  });
}
