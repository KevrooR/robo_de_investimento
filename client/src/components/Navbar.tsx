import { TrendingUp, Wifi, WifiOff } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { analysisApi } from '../services/api';

export default function Navbar() {
  const { data: status } = useQuery({
    queryKey: ['ollama-status'],
    queryFn:  analysisApi.status,
    refetchInterval: 30000,
    retry: false,
  });

  return (
    <header className="bg-sand-900 border-b border-sand-800 px-6 py-3">
      <div className="max-w-screen-xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-amber-600 p-2 rounded-lg">
            <TrendingUp className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-sand-50 font-bold text-lg leading-none">InvestBot AI</h1>
            <p className="text-sand-400 text-xs mt-0.5">Análise Fundamentalista com IA</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-sand-500 text-xs hidden sm:block">
            Dados: Fundamentus · brapi.dev
          </span>
          <div className="flex items-center gap-2 bg-sand-800 rounded-full px-3 py-1.5">
            {status?.online ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-300 text-xs font-medium">Ollama ativo</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-red-400" />
                <span className="text-red-400 text-xs font-medium">Ollama offline</span>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
