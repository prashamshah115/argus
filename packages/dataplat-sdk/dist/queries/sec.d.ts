/**
 * SEC data queries: insider trades, institutional holders, material events,
 * filings, dilution snapshots.
 * Backed by ClickHouse views and base tables.
 */
import type { DataPlatClient } from '../client.js';
export interface InsiderTrade {
    ticker: string;
    filedDate: string;
    reportDate: string;
    name: string;
    title: string | null;
    type: string;
    shares: number;
    price: number | null;
    value: number | null;
    sharesAfter: number | null;
    filingUrl: string;
}
export interface InsiderMonthly {
    month: string;
    buyCount: number;
    sellCount: number;
    buyValue: number | null;
    sellValue: number | null;
    netValue: number;
}
export interface InstitutionalHolder {
    name: string;
    sharesHeld: number;
    classPct: number | null;
    filedDate: string;
    formType: string;
    filingUrl: string;
}
export interface MaterialEvent {
    filedDate: string;
    reportDate: string | null;
    itemCode: string;
    itemDescription: string;
    filingUrl: string;
}
export interface SecFiling {
    formType: string;
    filedDate: string;
    primaryDocDesc: string | null;
    filingUrl: string;
}
export interface DilutionSnapshot {
    periodEnd: string;
    sharesOutstanding: number | null;
    sharesAuthorized: number | null;
    headroomPct: number | null;
    sbc: number | null;
    sbcPctRevenue: number | null;
    warrantsOutstanding: number | null;
    warrantExercisePrice: number | null;
    convertibleDebt: number | null;
    convertibleConversionPrice: number | null;
    optionsOutstanding: number | null;
    optionsExercisable: number | null;
    optionsAvgPrice: number | null;
    unvestedRSU: number | null;
    totalPotentialDilution: number;
    totalDilutionPct: number | null;
    netBuybackShares: number;
}
export interface DilutionTimeSeriesPoint {
    periodEnd: string;
    fiscalYear: string;
    fiscalPeriod: string;
    sharesOutstanding: number | null;
    weightedAvgBasic: number | null;
    weightedAvgDiluted: number | null;
    dilutiveEffect: number | null;
    sbc: number | null;
    sbcPctRevenue: number | null;
    buybackShares: number | null;
    buybackValue: number | null;
    sharesIssuedOptions: number | null;
    sharesIssuedRsuVested: number | null;
    unvestedRsu: number | null;
    optionsOutstanding: number | null;
    warrantsOutstanding: number | null;
    convertibleDebt: number | null;
    sharesAuthorized: number | null;
    headroomPct: number | null;
}
export declare function getInsiderTrades(client: DataPlatClient, ticker: string, days?: number, limit?: number): Promise<InsiderTrade[]>;
export declare function getInsiderMonthly(client: DataPlatClient, ticker: string, days?: number): Promise<InsiderMonthly[]>;
export declare function getInstitutionalHolders(client: DataPlatClient, ticker: string, limit?: number): Promise<InstitutionalHolder[]>;
export declare function getMaterialEvents(client: DataPlatClient, ticker: string, days?: number, limit?: number): Promise<MaterialEvent[]>;
export declare function getSecFilings(client: DataPlatClient, ticker: string, days?: number, limit?: number): Promise<SecFiling[]>;
export declare function getDilutionSnapshot(client: DataPlatClient, ticker: string): Promise<DilutionSnapshot | null>;
/**
 * Fetch dilution time series, falling back to annual ('FY') if the
 * requested quarterly periods return no data. Foreign private issuers
 * (e.g. 20-F filers like NBIS) only ever have FY periods.
 */
export declare function getDilutionTimeSeries(client: DataPlatClient, ticker: string, periods?: 'annual' | 'quarterly'): Promise<DilutionTimeSeriesPoint[]>;
//# sourceMappingURL=sec.d.ts.map