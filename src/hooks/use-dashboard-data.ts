import { useQuery } from '@tanstack/react-query';
import {
  getLatestPrices,
  getSparklines,
  getTreasuryYields,
  getTopMovers,
  getMostActive,
  getSectorPerformance,
  getTreemapData,
  getMomentumVelocity,
  getIVGauge,
  getPutCallRatio,
  getGEX,
  getMarketBreadth,
  get52WeekHighLowCounts,
  getNotableInsiderBuys,
  getUpcomingDividends,
} from '@/lib/sdk';
import type { MarketBreadth, HighLowCounts, NotableInsiderBuy, UpcomingDividend } from '@/lib/sdk';
import { INDEX_TICKERS } from '@/lib/constants';

export function useDashboardData() {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const [
        indexPrices,
        indexSparklines,
        yields,
        gainers,
        losers,
        active,
        sectors,
        treemap,
        momentum,
        ivGauge,
        pcRatio,
        gex,
        breadth,
        highLowCounts,
        insiderBuys,
        upcomingDividends,
      ] = await Promise.all([
        getLatestPrices([...INDEX_TICKERS]),
        getSparklines([...INDEX_TICKERS], 30),
        getTreasuryYields({ start: '2026-03-01' }),
        getTopMovers('gainers', 10),
        getTopMovers('losers', 10),
        getMostActive(10),
        getSectorPerformance(7),
        getTreemapData(),
        getMomentumVelocity('SPY', 26),
        getIVGauge('SPY'),
        getPutCallRatio('SPY', 60),
        getGEX('SPY'),
        getMarketBreadth(),
        get52WeekHighLowCounts(),
        getNotableInsiderBuys(5),
        getUpcomingDividends(8),
      ]);

      const latestYield = yields.at(-1) ?? null;
      const spyPrice = indexPrices.find((p) => p.ticker === 'SPY')?.close;

      return {
        indexPrices,
        indexSparklines,
        latestYield,
        gainers,
        losers,
        active,
        sectors,
        treemap,
        momentum,
        ivGauge,
        pcRatio,
        gex,
        spyPrice,
        breadth,
        highLowCounts,
        insiderBuys,
        upcomingDividends,
      };
    },
    staleTime: 60_000,
  });
}

export type { MarketBreadth, HighLowCounts, NotableInsiderBuy, UpcomingDividend };
