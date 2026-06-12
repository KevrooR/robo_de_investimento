import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { strategiesApi, stocksApi } from '../services/api';
import type { StrategyType, StockQuote } from '../types';
import StrategySelector from '../components/StrategySelector';
import StockTable from '../components/StockTable';
import NewsPanel from '../components/NewsPanel';
import AnalysisModal from '../components/AnalysisModal';
import { LayoutDashboard, RefreshCw, Info } from 'lucide-react';

export default function Dashboard() {
  const [strategy, setStrategy]         = useState<StrategyType | null>(null);
  const [analyzingTicker, setAnalyzing] = useState<string | null>(null);
  const [newsTicker, setNewsTicker]     = useState<string | undefined>();

  const { data, isLoading, isFetching, refetch, error } = useQuery({
    queryKey: ['strategy-filter', strategy],
    queryFn:  () => strategiesApi.filter(strategy!),
    enabled:  !!strategy,
    staleTime: 5 * 60 * 1000,
  });

  const tickers = data?.stocks?.map(s => s.papel) ?? [];

  const { data: quotesRaw, isLoading: quotesLoading } = useQuery({
    queryKey:  ['quotes', tickers.slice(0, 20).join(',')],
    queryFn:   () => stocksApi.quotes(tickers),
    enabled:   tickers.length > 0,
    staleTime: 60 * 1000,
    refetchInterval: 3 * 60 * 1000,
  });

  const quotesMap = new Map<string, StockQuote>(
    (quotesRaw ?? []).map(q => [q.symbol, q]),
  );

  function handleAnalyze(ticker: string) {
    setAnalyzing(ticker);
    setNewsTicker(ticker);
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-screen-xl mx-auto px-4 py-6 space-y-6">

        {/* Page title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="w-5 h-5 text-amber-600" />
            <h2 className="text-sand-800 font-semibold text-lg">Dashboard</h2>
          </div>
          {strategy && (
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="flex items-center gap-1.5 text-sand-500 hover:text-sand-800 text-sm transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          )}
        </div>

        {/* Strategy selector */}
        <section>
          <h3 className="text-sand-500 text-xs font-medium uppercase tracking-wider mb-3">
            Estratégia de Investimento
          </h3>
          <StrategySelector selected={strategy} onSelect={setStrategy} />
        </section>

        {/* Strategy info banner */}
        {data?.strategy && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex gap-3">
            <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-amber-800 font-medium text-sm">{data.strategy.investor}</p>
              <p className="text-amber-700/80 text-xs mt-0.5">{data.strategy.philosophy}</p>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {data.strategy.criteria.map(c => (
                  <span key={c} className="bg-amber-100 text-amber-700 rounded-full px-2 py-0.5 text-xs border border-amber-200">
                    {c}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
            Erro ao buscar ações: {(error as Error).message}
          </div>
        )}

        {/* Empty state before selection */}
        {!strategy && (
          <div className="bg-sand-50 border border-sand-100 rounded-xl p-12 text-center shadow-sm">
            <div className="text-5xl mb-3">📊</div>
            <p className="text-sand-800 font-semibold text-lg">Selecione uma estratégia</p>
            <p className="text-sand-500 text-sm mt-1">
              Escolha uma das estratégias acima para filtrar as ações da B3 pelos critérios do investidor
            </p>
          </div>
        )}

        {/* Main grid */}
        {(strategy || isLoading) && (
          <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6">
            <StockTable
              stocks={data?.stocks ?? []}
              quotes={quotesMap}
              isLoading={isLoading}
              quotesLoading={quotesLoading}
              onAnalyze={handleAnalyze}
            />
            <div className="h-[600px]">
              <NewsPanel ticker={newsTicker} />
            </div>
          </div>
        )}

        {/* Disclaimer */}
        <p className="text-sand-400 text-xs text-center pb-4">
          Informações baseadas em dados públicos do Fundamentus — fins educacionais.
          Não constituem recomendação de investimento.
        </p>
      </div>

      {analyzingTicker && (
        <AnalysisModal
          ticker={analyzingTicker}
          strategy={strategy ?? undefined}
          onClose={() => setAnalyzing(null)}
        />
      )}
    </div>
  );
}
