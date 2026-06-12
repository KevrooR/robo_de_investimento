import { useQuery } from '@tanstack/react-query';
import { strategiesApi } from '../services/api';
import type { StrategyType, StrategyInfo } from '../types';
import { CheckCircle2 } from 'lucide-react';

interface Props {
  selected: StrategyType | null;
  onSelect: (s: StrategyType) => void;
}

const ICONS: Record<StrategyType, string> = {
  graham:     '🏛️',
  greenblatt: '🧮',
  buffett:    '💎',
  lynch:      '📈',
  fisher:     '🚀',
};

export default function StrategySelector({ selected, onSelect }: Props) {
  const { data, isLoading } = useQuery({
    queryKey: ['strategies'],
    queryFn:  strategiesApi.list,
    staleTime: Infinity,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-28 bg-sand-200 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {data?.strategies.map((s: StrategyInfo) => {
        const active = selected === s.id;
        return (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={`
              relative text-left p-4 rounded-xl border-2 transition-all duration-150
              ${active
                ? 'border-amber-500 bg-amber-50 shadow-md shadow-amber-200'
                : 'border-sand-200 bg-sand-50 hover:border-amber-300 hover:bg-white'
              }
            `}
          >
            {active && (
              <CheckCircle2 className="absolute top-2 right-2 w-4 h-4 text-amber-500" />
            )}
            <div className="text-2xl mb-2">{ICONS[s.id]}</div>
            <div className={`font-semibold text-sm ${active ? 'text-amber-700' : 'text-sand-800'}`}>
              {s.name}
            </div>
            <div className="text-sand-500 text-xs mt-1 line-clamp-2 leading-snug">
              {s.philosophy}
            </div>
          </button>
        );
      })}
    </div>
  );
}
