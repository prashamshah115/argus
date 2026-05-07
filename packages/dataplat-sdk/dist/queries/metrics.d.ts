/**
 * FMP-computed metrics queries (ratios, key metrics, growth, EV, DCF, owner earnings, scores).
 * Tables: financial_ratios, financial_ratios_ttm, key_metrics, key_metrics_ttm,
 *         growth_metrics, enterprise_value, dcf_valuation, owner_earnings, financial_scores
 *
 * Note: TTM table columns don't have "TTM" suffix per schema convention (transform stripped it).
 * Note: DCF valuation table has 'flavor' enum column: 'basic' or 'levered'.
 */
import type { DataPlatClient } from '../client.js';
import type { FinancialRatios, FinancialRatiosTTM, KeyMetrics, KeyMetricsTTM, GrowthMetrics, EnterpriseValue, DCFValuation, DCFValuationFlavor, OwnerEarnings, FinancialScores, FiscalPeriodMetric } from '../types.js';
/**
 * Get financial ratios for a symbol (per-period: annual or quarterly).
 */
export declare function getFinancialRatios(client: DataPlatClient, symbol: string, period?: FiscalPeriodMetric, limit?: number): Promise<FinancialRatios[]>;
/**
 * Get TTM financial ratios for a symbol.
 */
export declare function getFinancialRatiosTTM(client: DataPlatClient, symbol: string): Promise<FinancialRatiosTTM | null>;
/**
 * Get key metrics for a symbol (per-period).
 */
export declare function getKeyMetrics(client: DataPlatClient, symbol: string, period?: FiscalPeriodMetric, limit?: number): Promise<KeyMetrics[]>;
/**
 * Get TTM key metrics for a symbol.
 */
export declare function getKeyMetricsTTM(client: DataPlatClient, symbol: string): Promise<KeyMetricsTTM | null>;
/**
 * Get growth metrics (YoY and multi-year CAGR) for a symbol.
 */
export declare function getGrowthMetrics(client: DataPlatClient, symbol: string, period?: FiscalPeriodMetric, limit?: number): Promise<GrowthMetrics[]>;
/**
 * Get enterprise value history for a symbol.
 */
export declare function getEnterpriseValue(client: DataPlatClient, symbol: string, start?: string, end?: string): Promise<EnterpriseValue[]>;
/**
 * Get DCF valuation for a symbol.
 * The 'flavor' parameter filters by valuation type: 'basic' or 'levered'.
 */
export declare function getDCFValuation(client: DataPlatClient, symbol: string, flavor?: DCFValuationFlavor): Promise<DCFValuation[]>;
/**
 * Get latest DCF valuation for a symbol.
 */
export declare function getLatestDCFValuation(client: DataPlatClient, symbol: string, flavor?: DCFValuationFlavor): Promise<DCFValuation | null>;
/**
 * Get owner earnings (Buffett-style) for a symbol.
 */
export declare function getOwnerEarnings(client: DataPlatClient, symbol: string, period?: FiscalPeriodMetric, limit?: number): Promise<OwnerEarnings[]>;
/**
 * Get financial scores (Altman Z-Score, Piotroski F-Score) for a symbol.
 */
export declare function getFinancialScores(client: DataPlatClient, symbol: string): Promise<FinancialScores | null>;
/**
 * Get historical financial scores for a symbol.
 */
export declare function getFinancialScoresHistory(client: DataPlatClient, symbol: string, limit?: number): Promise<FinancialScores[]>;
//# sourceMappingURL=metrics.d.ts.map