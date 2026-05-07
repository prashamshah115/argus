import type { DataPlatClient } from '../client.js';
import type { DateRangeParams } from '../types.js';
/** EIA Weekly Petroleum Status Report */
export interface EIAPetroleumWeekly {
    date: string;
    crudeProduction: number | null;
    crudeImports: number | null;
    crudeExports: number | null;
    crudeStocks: number | null;
    sprStocks: number | null;
    gasolineStocks: number | null;
    distillateStocks: number | null;
    productSupplied: number | null;
    gasolineSupplied: number | null;
    distillateSupplied: number | null;
    jetFuelSupplied: number | null;
    refineryUtilization: number | null;
    refineryInputs: number | null;
}
/** EIA Monthly Global Production + US Imports */
export interface EIAPetroleumMonthly {
    date: string;
    opecProduction: number | null;
    usProduction: number | null;
    russiaProduction: number | null;
    saudiProduction: number | null;
    iranProduction: number | null;
    iraqProduction: number | null;
    uaeProduction: number | null;
    worldProduction: number | null;
    importsPersianGulf: number | null;
    importsCanada: number | null;
    importsMexico: number | null;
    importsTotal: number | null;
}
/** OPEC production shares with MoM deltas */
export interface OPECShare {
    date: string;
    opecProduction: number | null;
    saudiProduction: number | null;
    iranProduction: number | null;
    iraqProduction: number | null;
    uaeProduction: number | null;
    russiaProduction: number | null;
    usProduction: number | null;
    worldProduction: number | null;
    saudiPct: number | null;
    iranPct: number | null;
    iraqPct: number | null;
    uaePct: number | null;
    opecMom: number | null;
    iranMom: number | null;
    usMom: number | null;
}
/** Persian Gulf import dependency */
export interface PersianGulfDependency {
    date: string;
    importsPersianGulf: number | null;
    importsTotal: number | null;
    gulfPct: number | null;
    gulfMom: number | null;
    totalMom: number | null;
}
/** Crude stocks vs 5-year average */
export interface PetroleumStocksVs5Yr {
    date: string;
    currentStocks: number;
    fiveYrAvg: number;
    fiveYrMin: number;
    fiveYrMax: number;
    vsAvg: number;
    vsAvgPct: number;
}
/**
 * Get EIA Weekly Petroleum Status Report data.
 */
export declare function getEIAPetroleumWeekly(client: DataPlatClient, params?: DateRangeParams): Promise<EIAPetroleumWeekly[]>;
/**
 * Get latest weekly petroleum report.
 */
export declare function getEIAPetroleumWeeklyLatest(client: DataPlatClient): Promise<EIAPetroleumWeekly | null>;
/**
 * Get EIA Monthly Global Production + US Imports data.
 */
export declare function getEIAPetroleumMonthly(client: DataPlatClient, params?: DateRangeParams): Promise<EIAPetroleumMonthly[]>;
/**
 * Get OPEC production shares with MoM deltas.
 * Computed from eia_petroleum_monthly.
 */
export declare function getOPECShare(client: DataPlatClient, params?: DateRangeParams): Promise<OPECShare[]>;
/**
 * Get Persian Gulf import dependency.
 * Computed from eia_petroleum_monthly.
 */
export declare function getPersianGulfDependency(client: DataPlatClient, params?: DateRangeParams): Promise<PersianGulfDependency[]>;
/**
 * Get crude stocks vs 5-year average/min/max.
 * Computed from eia_petroleum_weekly.
 */
export declare function getPetroleumStocksVs5Yr(client: DataPlatClient): Promise<PetroleumStocksVs5Yr[]>;
/** Weekly supply/demand metrics with WoW changes */
export interface PetroleumSupplyDemand {
    date: string;
    crudeProduction: number | null;
    crudeImports: number | null;
    crudeExports: number | null;
    crudeNetImports: number | null;
    crudeStocks: number | null;
    sprStocks: number | null;
    totalStocks: number | null;
    productSupplied: number | null;
    refineryUtilization: number | null;
    daysOfSupply: number | null;
    crudeStocksWow: number | null;
    sprStocksWow: number | null;
}
/**
 * Get petroleum supply/demand balance with WoW changes.
 */
export declare function getPetroleumSupplyDemand(client: DataPlatClient, params?: DateRangeParams): Promise<PetroleumSupplyDemand[]>;
/**
 * @deprecated Use getEIAPetroleumWeekly — alias for backward compat
 */
export declare const getPetroleumWeekly: typeof getEIAPetroleumWeekly;
//# sourceMappingURL=eia.d.ts.map