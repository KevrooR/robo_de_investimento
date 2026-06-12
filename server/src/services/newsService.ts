import Parser from 'rss-parser';
import { NewsItem } from '../types';

const parser = new Parser({
  timeout: 10000,
  customFields: { item: ['media:content', 'enclosure'] },
});

const GLOBAL_FEEDS = [
  {
    name: 'InfoMoney',
    url: 'https://www.infomoney.com.br/feed/',
  },
  {
    name: 'Valor Econômico',
    url: 'https://valor.globo.com/rss/topicos/mercados',
  },
  {
    name: 'Google News — B3',
    url: 'https://news.google.com/rss/search?q=B3+bolsa+ações+Brasil&hl=pt-BR&gl=BR&ceid=BR:pt-419',
  },
  {
    name: 'Google News — Mercado',
    url: 'https://news.google.com/rss/search?q=mercado+financeiro+investimento+Brasil&hl=pt-BR&gl=BR&ceid=BR:pt-419',
  },
];

function tickerFeed(ticker: string) {
  return {
    name: `Google News — ${ticker}`,
    url: `https://news.google.com/rss/search?q=${encodeURIComponent(`${ticker} ação bolsa resultados`)}+&hl=pt-BR&gl=BR&ceid=BR:pt-419`,
  };
}

async function parseFeed(source: { name: string; url: string }): Promise<NewsItem[]> {
  try {
    const feed = await parser.parseURL(source.url);
    return feed.items.slice(0, 6).map(item => ({
      title:   item.title   || '',
      link:    item.link    || '',
      pubDate: item.pubDate || new Date().toISOString(),
      source:  source.name,
      snippet: item.contentSnippet?.substring(0, 220).trim(),
    }));
  } catch {
    return [];
  }
}

export async function fetchMarketNews(): Promise<NewsItem[]> {
  const results = await Promise.all(GLOBAL_FEEDS.map(parseFeed));
  return dedupAndSort(results.flat());
}

export async function fetchTickerNews(ticker: string): Promise<NewsItem[]> {
  if (!/^[A-Z]{4}\d{1,2}$/.test(ticker)) throw new Error('Ticker inválido');

  const feeds = [tickerFeed(ticker), ...GLOBAL_FEEDS.slice(0, 2)];
  const results = await Promise.all(feeds.map(parseFeed));
  return dedupAndSort(results.flat()).slice(0, 20);
}

function dedupAndSort(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  return items
    .filter(n => {
      if (!n.title || !n.link) return false;
      if (seen.has(n.link)) return false;
      seen.add(n.link);
      return true;
    })
    .sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
}
