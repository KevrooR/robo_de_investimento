import axios from 'axios';
import type {
  Stock, StockDetails, StockQuote, NewsItem,
  AnalysisResult, StrategyInfo, StrategyType, OllamaStatus,
} from '../types';

const http = axios.create({
  baseURL: '/api',
  timeout: 30000,
});

export const stocksApi = {
  list: async (): Promise<{ total: number; stocks: Stock[] }> => {
    const { data } = await http.get('/stocks');
    return data;
  },

  detail: async (ticker: string): Promise<{ ticker: string; details: StockDetails | null; quote: StockQuote | null }> => {
    const { data } = await http.get(`/stocks/${ticker}`);
    return data;
  },

  quotes: async (tickers: string[]): Promise<StockQuote[]> => {
    if (!tickers.length) return [];
    const batch = tickers.slice(0, 20).join(',');
    const { data } = await http.get(`/stocks/${batch}/quotes`);
    return (data.quotes ?? []) as StockQuote[];
  },
};

export const strategiesApi = {
  list: async (): Promise<{ strategies: StrategyInfo[] }> => {
    const { data } = await http.get('/strategies');
    return data;
  },

  filter: async (strategy: StrategyType): Promise<{ strategy: StrategyInfo; total: number; stocks: Stock[] }> => {
    const { data } = await http.get(`/strategies/${strategy}/filter`);
    return data;
  },
};

export const analysisApi = {
  status: async (): Promise<OllamaStatus> => {
    const { data } = await http.get('/analysis/status');
    return data;
  },

  analyze: async (ticker: string, strategy?: StrategyType): Promise<AnalysisResult> => {
    const { data } = await http.post('/analysis', { ticker, strategy });
    return data;
  },
};

export const newsApi = {
  market: async (): Promise<{ total: number; news: NewsItem[] }> => {
    const { data } = await http.get('/news');
    return data;
  },

  ticker: async (ticker: string): Promise<{ ticker: string; total: number; news: NewsItem[] }> => {
    const { data } = await http.get(`/news/${ticker}`);
    return data;
  },
};
