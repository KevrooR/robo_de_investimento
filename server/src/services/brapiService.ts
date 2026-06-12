import { StockQuote } from '../types';
import { fetchStockQuoteFromFundamentus } from './fundamentusService';

async function batchedFetch<T>(
  items: string[],
  fn: (item: string) => Promise<T | null>,
  concurrency = 5,
): Promise<T[]> {
  const results: T[] = [];
  for (let i = 0; i < items.length; i += concurrency) {
    const batch = items.slice(i, i + concurrency);
    const settled = await Promise.allSettled(batch.map(fn));
    for (const r of settled) {
      if (r.status === 'fulfilled' && r.value != null) results.push(r.value);
    }
  }
  return results;
}

export async function fetchQuote(ticker: string): Promise<StockQuote | null> {
  return fetchStockQuoteFromFundamentus(ticker);
}

export async function fetchMultipleQuotes(tickers: string[]): Promise<StockQuote[]> {
  if (!tickers.length) return [];
  const valid = tickers.filter(t => /^[A-Z]{4}\d{1,2}$/.test(t));
  if (!valid.length) return [];
  return batchedFetch(valid, fetchStockQuoteFromFundamentus, 5);
}
