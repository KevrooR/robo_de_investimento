import axios from 'axios';
import * as cheerio from 'cheerio';
import iconv from 'iconv-lite';
import { Stock, StockDetails, StockQuote } from '../types';

const BASE_URL = 'https://www.fundamentus.com.br';

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
};

function parseNum(raw: string): number {
  if (!raw || raw === '-' || raw.trim() === '') return 0;
  const cleaned = raw
    .replace('%', '')
    .replace(/\s/g, '')
    .replace(/\./g, '')
    .replace(',', '.');
  const n = parseFloat(cleaned);
  return isNaN(n) ? 0 : n;
}

const COL_MAP: Record<string, keyof Stock> = {
  'Papel':              'papel',
  'Cotação':            'cotacao',
  'P/L':                'pl',
  'P/VP':               'pvp',
  'PSR':                'psr',
  'Div.Yield':          'divYield',
  'P/Ativo':            'pAtivo',
  'P/Cap.Giro':         'pCapGiro',
  'P/EBIT':             'pEbit',
  'P/Ativ Circ.Liq':    'pAtivoCirc',
  'EV/EBITDA':          'evEbitda',
  'EV/EBIT':            'evEbit',
  'Mrg Ebit':           'mrgEbit',
  'Mrg. Líq.':          'mrgLiq',
  'Liq. Corr.':         'liqCorr',
  'ROIC':               'roic',
  'ROE':                'roe',
  'Liq.2meses':         'liq2meses',
  'Patrim. Líq':        'patrimLiq',
  'Dív.Brut/ Patrim.':  'divBrutPatrim',
  'Cresc. Rec.5a':      'crescRec5a',
};

async function fetchLatin1(url: string, timeout = 20000): Promise<string> {
  const response = await axios.get(url, {
    headers: HEADERS,
    responseType: 'arraybuffer',
    timeout,
  });
  return iconv.decode(Buffer.from(response.data as ArrayBuffer), 'latin1');
}

let cache: { data: Stock[]; timestamp: number } | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export async function fetchStockList(): Promise<Stock[]> {
  if (cache && Date.now() - cache.timestamp < CACHE_TTL_MS) {
    return cache.data;
  }

  const html = await fetchLatin1(`${BASE_URL}/resultado.php`);
  const $ = cheerio.load(html);
  const table = $('table#resultado');

  if (!table.length) {
    throw new Error('Tabela de ações não encontrada no Fundamentus');
  }

  const headers: string[] = [];
  table.find('thead tr th').each((_, th) => {
    headers.push($(th).text().trim());
  });

  const stocks: Stock[] = [];

  table.find('tbody tr').each((_, tr) => {
    const cells = $(tr).find('td');
    if (!cells.length) return;

    const raw: Record<string, string> = {};
    headers.forEach((h, i) => {
      raw[h] = $(cells[i]).text().trim();
    });

    const papel = (raw['Papel'] || '').trim();
    if (!papel || !/^[A-Z]{4}\d{1,2}$/.test(papel)) return;

    const stock: Stock = {
      papel,
      cotacao:       parseNum(raw['Cotação']            || '0'),
      pl:            parseNum(raw['P/L']                || '0'),
      pvp:           parseNum(raw['P/VP']               || '0'),
      psr:           parseNum(raw['PSR']                || '0'),
      divYield:      parseNum(raw['Div.Yield']          || '0'),
      pAtivo:        parseNum(raw['P/Ativo']            || '0'),
      pCapGiro:      parseNum(raw['P/Cap.Giro']         || '0'),
      pEbit:         parseNum(raw['P/EBIT']             || '0'),
      pAtivoCirc:    parseNum(raw['P/Ativ Circ.Liq']    || '0'),
      evEbitda:      parseNum(raw['EV/EBITDA']          || '0'),
      evEbit:        parseNum(raw['EV/EBIT']            || '0'),
      mrgEbit:       parseNum(raw['Mrg Ebit']           || '0'),
      mrgLiq:        parseNum(raw['Mrg. Líq.']          || '0'),
      liqCorr:       parseNum(raw['Liq. Corr.']         || '0'),
      roic:          parseNum(raw['ROIC']               || '0'),
      roe:           parseNum(raw['ROE']                || '0'),
      liq2meses:     parseNum(raw['Liq.2meses']         || '0'),
      patrimLiq:     parseNum(raw['Patrim. Líq']        || '0'),
      divBrutPatrim: parseNum(raw['Dív.Brut/ Patrim.']  || '0'),
      crescRec5a:    parseNum(raw['Cresc. Rec.5a']      || '0'),
    };

    stocks.push(stock);
  });

  if (stocks.length === 0) {
    throw new Error('Nenhuma ação encontrada — a estrutura do Fundamentus pode ter mudado');
  }

  cache = { data: stocks, timestamp: Date.now() };
  return stocks;
}

export async function fetchStockDetails(ticker: string): Promise<StockDetails | null> {
  if (!/^[A-Z]{4}\d{1,2}$/.test(ticker)) {
    throw new Error('Ticker inválido');
  }

  const html = await fetchLatin1(`${BASE_URL}/detalhes.php?papel=${ticker}`, 15000);
  const $ = cheerio.load(html);

  const dadosEmpresa = {
    empresa: 'Não informado',
    setor: 'Não informado',
    subsetor: 'Não informado',
    dataUltimoBalanco: 'Não informado',
  };

  const spans = $('span.txt');
  spans.each((i, el) => {
    const label = $(el).text().trim();
    if (label === 'Empresa' && i + 1 < spans.length)          dadosEmpresa.empresa = $(spans[i + 1]).text().trim();
    else if (label === 'Setor' && i + 1 < spans.length)       dadosEmpresa.setor = $(spans[i + 1]).text().trim();
    else if (label === 'Subsetor' && i + 1 < spans.length)    dadosEmpresa.subsetor = $(spans[i + 1]).text().trim();
    else if (label.includes('balanço') && i + 1 < spans.length) dadosEmpresa.dataUltimoBalanco = $(spans[i + 1]).text().trim();
  });

  return { dadosEmpresa };
}

export async function fetchStockQuoteFromFundamentus(ticker: string): Promise<StockQuote | null> {
  if (!/^[A-Z]{4}\d{1,2}$/.test(ticker)) return null;

  try {
    const html = await fetchLatin1(`${BASE_URL}/detalhes.php?papel=${ticker}`, 12000);
    const $ = cheerio.load(html);

    let cotacao = 0;
    const spans = $('span.txt');
    spans.each((i, el) => {
      if ($(el).text().trim() === 'Cotação' && i + 1 < spans.length) {
        cotacao = parseNum($(spans[i + 1]).text().trim());
      }
    });

    if (!cotacao) return null;

    const oscilFont = $('span.oscil').first().find('font');
    const variaDiaPct = oscilFont.length
      ? parseNum(oscilFont.text().trim().replace('%', ''))
      : 0;

    return {
      symbol: ticker,
      shortName: ticker,
      longName: ticker,
      currency: 'BRL',
      regularMarketPrice: cotacao,
      regularMarketChange: cotacao * (variaDiaPct / 100) / (1 + variaDiaPct / 100),
      regularMarketChangePercent: variaDiaPct,
      regularMarketVolume: 0,
      marketCap: 0,
    };
  } catch {
    return null;
  }
}

export function clearCache(): void {
  cache = null;
}
