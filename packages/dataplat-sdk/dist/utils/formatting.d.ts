/** Format as USD currency: $1,234.56 */
export declare function formatCurrency(value: number, decimals?: number): string;
/** Format large numbers: 1.2B, 345.6M, 12.3K */
export declare function formatLargeNumber(value: number): string;
/** Format as percentage: +12.34% or -5.67% */
export declare function formatPercent(value: number, decimals?: number): string;
/** Format a date string for display: "Apr 3, 2026" */
export declare function formatDate(dateStr: string): string;
/** Format a date as compact: "2026-04-03" */
export declare function formatDateCompact(dateStr: string): string;
/** Format volume: 12.3M, 456.7K */
export declare function formatVolume(value: number): string;
//# sourceMappingURL=formatting.d.ts.map