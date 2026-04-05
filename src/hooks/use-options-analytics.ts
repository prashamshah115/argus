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
  getHVvsIV,
  getLatestPrices,
  getUnusualActivity,
  getVolumeGtOI,
  getExpirations,
} from '@/lib/sdk';

export function useOptionsAnalytics(underlying: string) {
  return useQuery({
    queryKey: ['options-analytics', underlying],
    queryFn: async () => {
      const [
        gauge, ivHistory, pcRatio, gex, termStructure, skew,
        oiWalls, ivSurface, hviv, prices, unusual, volGtOI, expirations,
      ] = await Promise.all([
        getIVGauge(underlying),
        getATMIVHistory(underlying, 365),
        getPutCallRatio(underlying, 90),
        getGEX(underlying),
        getIVTermStructure(underlying),
        getSkewHistory(underlying, 180),
        getOIWalls(underlying),
        getIVSurface({ underlying }),
        getHVvsIV(underlying, 365),
        getLatestPrices([underlying]),
        getUnusualActivity(underlying, 3, 500, 25),
        getVolumeGtOI(underlying, 500, 15),
        getExpirations(underlying),
      ]);

      return {
        gauge,
        ivHistory,
        pcRatio,
        gex,
        termStructure,
        skew,
        oiWalls,
        ivSurface,
        hviv,
        price: prices[0]?.close,
        unusual,
        volGtOI,
        expirations,
      };
    },
    staleTime: 60_000,
  });
}
