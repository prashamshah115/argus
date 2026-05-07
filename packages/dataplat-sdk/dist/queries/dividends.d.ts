import type { DataPlatClient } from '../client.js';
import type { Dividend } from '../types.js';
export declare function getDividends(client: DataPlatClient, ticker: string): Promise<Dividend[]>;
export declare function getDividendCalendar(client: DataPlatClient, start: string, end: string): Promise<Dividend[]>;
//# sourceMappingURL=dividends.d.ts.map