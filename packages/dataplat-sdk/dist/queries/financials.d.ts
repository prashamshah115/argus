import type { DataPlatClient } from '../client.js';
import type { Financial, FinancialsParams, MetricParams, MetricDataPoint } from '../types.js';
export declare function getFinancials(client: DataPlatClient, params: FinancialsParams): Promise<Financial[]>;
export declare function getIncomeStatement(client: DataPlatClient, ticker: string, timeframe?: 'annual' | 'quarterly', limit?: number): Promise<Financial[]>;
export declare function getBalanceSheet(client: DataPlatClient, ticker: string, timeframe?: 'annual' | 'quarterly', limit?: number): Promise<Financial[]>;
export declare function getCashFlow(client: DataPlatClient, ticker: string, timeframe?: 'annual' | 'quarterly', limit?: number): Promise<Financial[]>;
/** Get a single metric across multiple tickers for comparison. */
export declare function getMetric(client: DataPlatClient, params: MetricParams): Promise<MetricDataPoint[]>;
//# sourceMappingURL=financials.d.ts.map