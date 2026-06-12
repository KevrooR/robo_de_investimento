import { useState } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Brain, ExternalLink, BarChart2, TrendingUp, TrendingDown, RefreshCw } from 'lucide-react';
import type { Stock, StockQuote } from '../types';

interface Props {
  stocks: Stock[];
  quotes: Map<string, StockQuote>;
  isLoading: boolean;
  quotesLoading: boolean;
  onAnalyze: (ticker: string) => void;
}

type SortKey = keyof Stock;

function fmt(n: number, digits = 2): string {
  if (n === 0 || isNaN(n)) return '—';
  return n.toLocaleString('pt-BR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
function fmtPct(n: number): string {
  if (n === 0 || isNaN(n)) return '—';
  return `${fmt(n)}%`;
}
function fmtCurrency(n: number): string {
  if (!n || isNaN(n)) return '—';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 });
}

const FUND_COLS: { key: SortKey; label: string; render: (s: Stock) => string; color?: (s: Stock) => string }[] = [
  { key: 'pl',            label: 'P/L',        render: s => fmt(s.pl),
    color: s => s.pl > 0 && s.pl < 15 ? 'text-green-700 font-medium' : s.pl > 25 ? 'text-red-600' : 'text-sand-700' },
  { key: 'pvp',           label: 'P/VP',       render: s => fmt(s.pvp),
    color: s => s.pvp < 1.5 ? 'text-green-700 font-medium' : s.pvp > 3 ? 'text-red-600' : 'text-sand-700' },
  { key: 'roe',           label: 'ROE',        render: s => fmtPct(s.roe),
    color: s => s.roe > 15 ? 'text-green-700 font-medium' : s.roe < 0 ? 'text-red-600' : 'text-sand-700' },
  { key: 'roic',          label: 'ROIC',       render: s => fmtPct(s.roic),
    color: s => s.roic > 12 ? 'text-green-700 font-medium' : s.roic < 0 ? 'text-red-600' : 'text-sand-700' },
  { key: 'mrgLiq',        label: 'Mrg. Líq.',  render: s => fmtPct(s.mrgLiq),
    color: s => s.mrgLiq > 10 ? 'text-green-700 font-medium' : s.mrgLiq < 0 ? 'text-red-600' : 'text-sand-700' },
  { key: 'divBrutPatrim', label: 'Dív/PL',     render: s => fmt(s.divBrutPatrim),
    color: s => s.divBrutPatrim < 0.5 ? 'text-green-700 font-medium' : s.divBrutPatrim > 2 ? 'text-red-600' : 'text-sand-700' },
  { key: 'crescRec5a',    label: 'Cresc. 5a',  render: s => fmtPct(s.crescRec5a),
    color: s => s.crescRec5a > 10 ? 'text-green-700 font-medium' : s.crescRec5a < 0 ? 'text-red-600' : 'text-sand-700' },
  { key: 'evEbitda',      label: 'EV/EBITDA',  render: s => fmt(s.evEbitda) },
  { key: 'divYield',      label: 'Div. Yield', render: s => fmtPct(s.divYield),
    color: s => s.divYield > 5 ? 'text-green-700 font-medium' : 'text-sand-700' },
];

export default function StockTable({ stocks, quotes, isLoading, quotesLoading, onAnalyze }: Props) {
  const [sortKey, setSortKey] = useState<SortKey>('roe');
  const [sortAsc, setSortAsc] = useState(false);
  const [search, setSearch]   = useState('');

  const filtered = stocks.filter(s =>
    s.papel.toLowerCase().includes(search.toLowerCase()),
  );

  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortKey] as number;
    const bv = b[sortKey] as number;
    return sortAsc ? av - bv : bv - av;
  });

  function handleSort(key: SortKey) {
    if (key === sortKey) setSortAsc(p => !p);
    else { setSortKey(key); setSortAsc(false); }
  }

  function SortIcon({ col }: { col: SortKey }) {
    if (col !== sortKey) return <ArrowUpDown className="w-3 h-3 text-sand-300" />;
    return sortAsc
      ? <ArrowUp   className="w-3 h-3 text-amber-600" />
      : <ArrowDown className="w-3 h-3 text-amber-600" />;
  }

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-sand-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-sand-200">
          <div className="h-8 bg-sand-100 rounded-lg w-48 animate-pulse" />
        </div>
        <div className="divide-y divide-sand-100">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="px-4 py-3 flex gap-4">
              <div className="h-4 bg-sand-100 rounded w-16 animate-pulse" />
              <div className="h-4 bg-sand-100 rounded flex-1 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-sand-200 overflow-hidden shadow-sm">
      <div className="p-4 border-b border-sand-200 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div>
            <span className="text-sand-900 font-semibold">{sorted.length} ações</span>
            <span className="text-sand-500 text-sm ml-2">encontradas</span>
          </div>
          {quotesLoading && (
            <span className="flex items-center gap-1 text-xs text-sand-400">
              <RefreshCw className="w-3 h-3 animate-spin" />
              Buscando cotações…
            </span>
          )}
          {!quotesLoading && quotes.size > 0 && (
            <span className="text-xs text-green-600 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">
              Cotações ao vivo
            </span>
          )}
        </div>
        <input
          type="text"
          placeholder="Filtrar por ticker…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="bg-white border border-sand-200 text-sand-800 placeholder-sand-400 text-sm rounded-lg px-3 py-1.5 w-44 focus:outline-none focus:border-amber-400"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-sand-200 bg-sand-50">
              <th className="text-left px-4 py-3 text-sand-500 font-medium whitespace-nowrap sticky left-0 bg-sand-50">Papel</th>
              <th className="text-right px-3 py-3 text-sand-500 font-medium whitespace-nowrap">Cotação</th>
              <th className="text-right px-3 py-3 text-sand-500 font-medium whitespace-nowrap">Variação</th>
              {FUND_COLS.map(col => (
                <th
                  key={col.key as string}
                  onClick={() => handleSort(col.key)}
                  className="text-right px-3 py-3 text-sand-500 font-medium whitespace-nowrap cursor-pointer hover:text-sand-800 select-none"
                >
                  <div className="flex items-center justify-end gap-1">
                    {col.label}
                    <SortIcon col={col.key} />
                  </div>
                </th>
              ))}
              <th className="px-4 py-3 text-sand-500 font-medium text-center whitespace-nowrap">Links</th>
              <th className="px-4 py-3 text-sand-500 font-medium text-center">IA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand-100">
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={FUND_COLS.length + 5} className="text-center py-12 text-sand-400">
                  Nenhuma ação encontrada com os critérios aplicados
                </td>
              </tr>
            ) : (
              sorted.map(stock => {
                const q = quotes.get(stock.papel);
                const price    = q?.regularMarketPrice   ?? stock.cotacao;
                const change   = q?.regularMarketChange;
                const changePct= q?.regularMarketChangePercent;
                const hasLive  = !!q;

                return (
                  <tr key={stock.papel} className="hover:bg-sand-50 transition-colors">
                    {/* Ticker */}
                    <td className="px-4 py-3 sticky left-0 bg-white">
                      <span className="font-mono font-semibold text-sand-900">{stock.papel}</span>
                    </td>

                    {/* Cotação em tempo real */}
                    <td className="text-right px-3 py-3 font-mono font-semibold text-sand-900 whitespace-nowrap">
                      {quotesLoading && !hasLive ? (
                        <span className="inline-block h-4 w-16 bg-sand-100 rounded animate-pulse" />
                      ) : price ? (
                        fmtCurrency(price)
                      ) : '—'}
                    </td>

                    {/* Variação do dia */}
                    <td className="text-right px-3 py-3 whitespace-nowrap">
                      {quotesLoading && !hasLive ? (
                        <span className="inline-block h-4 w-12 bg-sand-100 rounded animate-pulse" />
                      ) : changePct != null ? (
                        <span className={`inline-flex items-center gap-0.5 text-xs font-semibold px-1.5 py-0.5 rounded-full ${
                          changePct >= 0
                            ? 'text-green-700 bg-green-50'
                            : 'text-red-600 bg-red-50'
                        }`}>
                          {changePct >= 0
                            ? <TrendingUp  className="w-3 h-3" />
                            : <TrendingDown className="w-3 h-3" />}
                          {changePct >= 0 ? '+' : ''}{fmt(changePct)}%
                        </span>
                      ) : (
                        <span className="text-sand-300 text-xs">—</span>
                      )}
                    </td>

                    {/* Fundamentos */}
                    {FUND_COLS.map(col => (
                      <td
                        key={col.key as string}
                        className={`text-right px-3 py-3 font-mono text-sm ${col.color ? col.color(stock) : 'text-sand-700'}`}
                      >
                        {col.render(stock)}
                      </td>
                    ))}

                    {/* Links */}
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        <a
                          href={`https://investidor10.com.br/acoes/${stock.papel.toLowerCase()}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ver no Investidor10"
                          className="flex items-center gap-1 text-xs text-sand-500 hover:text-amber-600 transition-colors border border-sand-200 hover:border-amber-400 rounded px-2 py-0.5 whitespace-nowrap"
                        >
                          <BarChart2 className="w-3 h-3" />
                          I10
                        </a>
                        <a
                          href={`https://www.fundamentus.com.br/detalhes.php?papel=${stock.papel}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ver no Fundamentus"
                          className="text-sand-400 hover:text-amber-600 transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>

                    {/* Analisar */}
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => onAnalyze(stock.papel)}
                        className="inline-flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 hover:border-amber-400 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors"
                      >
                        <Brain className="w-3.5 h-3.5" />
                        Analisar
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
