import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { stocksApi } from '../services/api';
import type { StrategyType } from '../types';
import { X, Brain, AlertTriangle, Loader2, TrendingUp, TrendingDown, Minus, RefreshCw } from 'lucide-react';

interface Props {
  ticker: string;
  strategy?: StrategyType;
  onClose: () => void;
}

function formatAnalysis(text: string) {
  return text.split('\n').map((line, i) => {
    if (/^\*{1,2}(.+)\*{1,2}$/.test(line.trim()) || /^#{1,3}\s/.test(line.trim())) {
      const clean = line.replace(/\*+/g, '').replace(/^#{1,3}\s/, '').trim();
      return <p key={i} className="font-semibold text-sand-900 mt-4 mb-1 text-[15px]">{clean}</p>;
    }
    if (/^\d+\.\s/.test(line.trim())) {
      return <p key={i} className="text-sand-800 ml-4 my-0.5">{line}</p>;
    }
    if (/^[-•]\s/.test(line.trim())) {
      return <p key={i} className="text-sand-700 ml-6 my-0.5">• {line.replace(/^[-•]\s/, '')}</p>;
    }
    if (line.trim() === '') return <br key={i} />;
    return <p key={i} className="text-sand-800 my-0.5 leading-relaxed">{line}</p>;
  });
}

function detectRecommendation(text: string): 'compra' | 'venda' | 'neutro' {
  const lower = text.toLowerCase();
  if (lower.includes('compra')) return 'compra';
  if (lower.includes('venda'))  return 'venda';
  return 'neutro';
}

function RecommendationBadge({ rec }: { rec: 'compra' | 'venda' | 'neutro' }) {
  if (rec === 'compra') return (
    <span className="flex items-center gap-1 bg-green-100 text-green-800 border border-green-300 rounded-full px-3 py-1 text-sm font-semibold">
      <TrendingUp className="w-4 h-4" /> Compra
    </span>
  );
  if (rec === 'venda') return (
    <span className="flex items-center gap-1 bg-red-100 text-red-800 border border-red-300 rounded-full px-3 py-1 text-sm font-semibold">
      <TrendingDown className="w-4 h-4" /> Venda
    </span>
  );
  return (
    <span className="flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-300 rounded-full px-3 py-1 text-sm font-semibold">
      <Minus className="w-4 h-4" /> Neutro
    </span>
  );
}

export default function AnalysisModal({ ticker, strategy, onClose }: Props) {
  const [text, setText]         = useState('');
  const [isDone, setIsDone]     = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [isLoading, setLoading] = useState(true);
  const esRef = useRef<EventSource | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  const { data: detail } = useQuery({
    queryKey: ['stock-detail', ticker],
    queryFn:  () => stocksApi.detail(ticker),
    staleTime: 5 * 60 * 1000,
  });

  function startStream() {
    setText('');
    setIsDone(false);
    setError(null);
    setLoading(true);

    esRef.current?.close();

    const params = new URLSearchParams({ ticker });
    if (strategy) params.set('strategy', strategy);
    const es = new EventSource(`/api/analysis/stream?${params.toString()}`);
    esRef.current = es;

    es.onmessage = (event: MessageEvent) => {
      const data = JSON.parse(event.data as string) as {
        token?: string; done?: boolean; error?: string; timestamp?: string;
      };

      if (data.error) {
        setError(data.error);
        setLoading(false);
        es.close();
        return;
      }
      if (data.token) {
        setLoading(false);
        setText(prev => prev + data.token);
        if (bodyRef.current) {
          bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
        }
      }
      if (data.done) {
        setIsDone(true);
        setLoading(false);
        es.close();
      }
    };

    es.onerror = () => {
      setError('Falha na conexão com o servidor. Tente novamente.');
      setLoading(false);
      es.close();
    };
  }

  useEffect(() => {
    startStream();
    return () => esRef.current?.close();
  }, []);

  const empresa = detail?.details?.dadosEmpresa?.empresa;
  const setor   = detail?.details?.dadosEmpresa?.setor;
  const rec     = text ? detectRecommendation(text) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-sand-900/50 backdrop-blur-sm"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white border border-sand-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl shadow-sand-900/10">

        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-sand-200">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Brain className="w-5 h-5 text-amber-600" />
              <span className="text-sand-900 font-bold text-lg font-mono">{ticker}</span>
              {rec && isDone && <RecommendationBadge rec={rec} />}
              {isLoading && (
                <span className="flex items-center gap-1.5 text-amber-700 text-sm">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Gerando análise…
                </span>
              )}
            </div>
            {empresa && empresa !== 'Não informado' && (
              <p className="text-sand-600 text-sm mt-1">{empresa}</p>
            )}
            {setor && setor !== 'Não informado' && (
              <p className="text-sand-500 text-xs">{setor}</p>
            )}
            {strategy && (
              <p className="text-amber-600 text-xs mt-1">Estratégia: {strategy}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(isDone || error) && (
              <button
                onClick={startStream}
                title="Regenerar análise"
                className="text-sand-400 hover:text-amber-600 p-1 rounded-lg hover:bg-sand-100 transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="text-sand-400 hover:text-sand-700 p-1 rounded-lg hover:bg-sand-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div ref={bodyRef} className="flex-1 overflow-y-auto p-5">

          {/* Loading state — no text yet */}
          {isLoading && !text && (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
              <p className="text-sand-600 text-sm">Conectando ao Ollama…</p>
              <p className="text-sand-400 text-xs">O modelo precisa processar o prompt antes do primeiro token</p>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="flex flex-col items-center gap-3 py-8">
              <AlertTriangle className="w-8 h-8 text-amber-500" />
              <p className="text-sand-800 font-medium">Falha na análise</p>
              <p className="text-sand-600 text-sm text-center max-w-sm">{error}</p>
              <button
                onClick={startStream}
                className="mt-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg px-4 py-2 text-sm font-medium transition-colors"
              >
                Tentar novamente
              </button>
            </div>
          )}

          {/* Streaming / done text */}
          {text && (
            <div className="text-sm">
              {formatAnalysis(text)}
              {!isDone && (
                <span className="inline-block w-2 h-4 bg-amber-500 animate-pulse ml-0.5 align-text-bottom rounded-sm" />
              )}
              {isDone && (
                <p className="text-sand-400 text-xs mt-6 border-t border-sand-200 pt-4">
                  Modelo: Ollama ({strategy ? `estratégia ${strategy}` : 'análise livre'})
                  {' · '}Não é recomendação de investimento.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
