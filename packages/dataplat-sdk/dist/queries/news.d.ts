/**
 * News article queries — `news_articles` table.
 * Categories: stock | press_release | general | crypto | forex.
 */
import type { DataPlatClient } from '../client.js';
import type { NewsArticle, NewsCategory, DateRangeParams } from '../types.js';
/**
 * Get news articles for a specific ticker, optionally filtered by category and date range.
 */
export declare function getNewsByTicker(client: DataPlatClient, params: {
    ticker: string;
    category?: NewsCategory;
    limit?: number;
} & DateRangeParams): Promise<NewsArticle[]>;
/**
 * Get the latest news articles across all tickers (or filtered by category).
 */
export declare function getLatestNews(client: DataPlatClient, params?: {
    category?: NewsCategory;
    limit?: number;
}): Promise<NewsArticle[]>;
/**
 * Count of articles per ticker over a date window — useful for spotting news bursts.
 */
export declare function getNewsCountByTicker(client: DataPlatClient, params: {
    tickers: string[];
} & DateRangeParams): Promise<{
    ticker: string;
    count: number;
}[]>;
//# sourceMappingURL=news.d.ts.map