import { useQuery } from '@tanstack/react-query';
import {
  getIVGauge,
  getATMIVHistory,
  getPutCallRatio,
  getGEX,
  getIVTermStructure,
  getSkewHistory,
  getOIWalls,
  getIVSurface,
  getFlowSurface,
  getHVvsIV,
  getLatestPrices,
  getUnusualActivity,
  getVolumeGtOI,
  getExpirations,
} from '@/lib/sdk';

function settled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === 'fulfilled' ? result.value : null;
}

export function useOptionsAnalytics(underlying: string) {
  return useQuery({
    queryKey: ['options-analytics', underlying],
    queryFn: async () => {
      const [
        gaugeResult, ivHistoryResult, pcRatioResult, gexResult,
        termStructureResult, skewResult, oiWallsResult, ivSurfaceResult,
        flowSurfaceResult, hvivResult, pricesResult, unusualResult, volGtOIResult, expirationsResult,
      ] = await Promise.allSettled([
        getIVGauge(underlying),
        getATMIVHistory(underlying, 365),
        getPutCallRatio(underlying, 90),
        getGEX(underlying),
        getIVTermStructure(underlying),
        getSkewHistory(underlying, 180),
        getOIWalls(underlying),
        getIVSurface({ underlying }),
        getFlowSurface({ underlying }),
        getHVvsIV(underlying, 365),
        getLatestPrices([underlying]),
        getUnusualActivity(underlying, 3, 500, 25),
        getVolumeGtOI(underlying, 500, 15),
        getExpirations(underlying),
      ]);

      return {
        gauge: settled(gaugeResult),
        ivHistory: settled(ivHistoryResult) ?? [],
        pcRatio: settled(pcRatioResult) ?? [],
        gex: settled(gexResult) ?? [],
        termStructure: settled(termStructureResult) ?? [],
        skew: settled(skewResult) ?? [],
        oiWalls: settled(oiWallsResult) ?? [],
        ivSurface: settled(ivSurfaceResult) ?? [],
        flowSurface: settled(flowSurfaceResult) ?? { tradeDate: '', points: [] },
        hviv: settled(hvivResult) ?? [],
        price: settled(pricesResult)?.[0]?.close,
        unusual: settled(unusualResult) ?? [],
        volGtOI: settled(volGtOIResult) ?? [],
        expirations: settled(expirationsResult) ?? [],
      };
    },
    staleTime: 60_000,
  });
}
