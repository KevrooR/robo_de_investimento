import { useQuery } from '@tanstack/react-query';
import { newsApi } from '../services/api';
import type { NewsItem } from '../types';
import { Newspaper, ExternalLink, RefreshCw } from 'lucide-react';

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60)  return `${mins}min atrás`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)   return `${hrs}h atrás`;
  return `${Math.floor(hrs / 24)}d atrás`;
}

interface Props { ticker?: string; }

export default function NewsPanel({ ticker }: Props) {
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey:        ticker ? ['news', ticker] : ['news'],
    queryFn:         () => ticker ? newsApi.ticker(ticker) : newsApi.market(),
    staleTime:       5 * 60 * 1000,
    refetchInterval: 10 * 60 * 1000,
  });

  const news: NewsItem[] = (data as any)?.news ?? [];

  return (
    <div className="bg-white rounded-xl border border-sand-200 flex flex-col h-full shadow-sm">
      <div className="flex items-center justify-between p-4 border-b border-sand-200">
        <div className="flex items-center gap-2">
          <Newspaper className="w-4 h-4 text-amber-600" />
          <span className="text-sand-800 font-semibold text-sm">
            {ticker ? `Notícias — ${ticker}` : 'Notícias do Mercado'}
          </span>
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-sand-400 hover:text-sand-700 transition-colors"
          title="Atualizar"
        >
          <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="overflow-y-auto flex-1 divide-y divide-sand-100">
        {isLoading ? (
          <div className="p-4 space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-2">
                <div className="h-4 bg-sand-200 rounded animate-pulse" />
                <div className="h-3 bg-sand-200 rounded w-3/4 animate-pulse" />
              </div>
            ))}
          </div>
        ) : news.length === 0 ? (
          <div className="p-8 text-center text-sand-400 text-sm">Nenhuma notícia disponível</div>
        ) : (
          news.map((item, i) => (
            <a
              key={`${item.link}-${i}`}
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col gap-1 p-4 hover:bg-sand-100 transition-colors group"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sand-800 text-sm leading-snug group-hover:text-sand-900 line-clamp-2 flex-1">
                  {item.title}
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-sand-300 group-hover:text-amber-500 flex-shrink-0 mt-0.5" />
              </div>
              <div className="flex items-center gap-2 text-xs text-sand-400">
                <span className="bg-sand-200 rounded px-1.5 py-0.5">{item.source}</span>
                <span>{timeAgo(item.pubDate)}</span>
              </div>
              {item.snippet && (
                <p className="text-sand-400 text-xs line-clamp-2 leading-relaxed mt-0.5">{item.snippet}</p>
              )}
            </a>
          ))
        )}
      </div>
    </div>
  );
}
