import type { DataPlatClient } from '../client.js';
import type { TreasuryYield, YieldCurvePoint, InflationData, LaborMarketData, InflationExpectation, DateRangeParams } from '../types.js';
export declare function getTreasuryYields(client: DataPlatClient, params?: DateRangeParams): Promise<TreasuryYield[]>;
export declare function getYieldCurve(client: DataPlatClient, date: string): Promise<YieldCurvePoint[]>;
export declare function getYieldCurveTimeSeries(client: DataPlatClient, dates: string[]): Promise<{
    date: string;
    curve: YieldCurvePoint[];
}[]>;
export declare function getInflation(client: DataPlatClient, params?: DateRangeParams): Promise<InflationData[]>;
export declare function getLaborMarket(client: DataPlatClient, params?: DateRangeParams): Promise<LaborMarketData[]>;
export declare function getInflationExpectations(client: DataPlatClient, params?: DateRangeParams): Promise<InflationExpectation[]>;
//# sourceMappingURL=macro.d.ts.map