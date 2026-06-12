export interface Stock {
  papel: string;
  cotacao: number;
  pl: number;
  pvp: number;
  psr: number;
  divYield: number;
  pAtivo: number;
  pCapGiro: number;
  pEbit: number;
  pAtivoCirc: number;
  evEbitda: number;
  evEbit: number;
  mrgEbit: number;
  mrgLiq: number;
  liqCorr: number;
  roic: number;
  roe: number;
  liq2meses: number;
  patrimLiq: number;
  divBrutPatrim: number;
  crescRec5a: number;
  peg?: number;
}

export interface StockDetails {
  dadosEmpresa: {
    empresa: string;
    setor: string;
    subsetor: string;
    dataUltimoBalanco: string;
  };
}

export interface StockQuote {
  symbol: string;
  shortName: string;
  longName: string;
  currency: string;
  regularMarketPrice: number;
  regularMarketChange: number;
  regularMarketChangePercent: number;
  regularMarketVolume: number;
  marketCap: number;
  logourl?: string;
}

export interface NewsItem {
  title: string;
  link: string;
  pubDate: string;
  source: string;
  snippet?: string;
}

export interface AnalysisResult {
  papel: string;
  analise: string;
  estrategia?: string;
  timestamp: string;
}

export type StrategyType = 'graham' | 'greenblatt' | 'buffett' | 'lynch' | 'fisher';

export interface StrategyInfo {
  id: StrategyType;
  name: string;
  investor: string;
  philosophy: string;
  criteria: string[];
}

export interface OllamaStatus {
  online: boolean;
  models: string[];
}
