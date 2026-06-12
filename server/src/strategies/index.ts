import { Stock, StrategyInfo, StrategyType } from '../types';

// ─────────────────────────────────────────────────────────────────────────────
// Metadados exibidos na UI
// ─────────────────────────────────────────────────────────────────────────────

export const STRATEGY_INFO: Record<StrategyType, StrategyInfo> = {
  graham: {
    id: 'graham',
    name: 'Benjamin Graham',
    investor: 'Benjamin Graham',
    philosophy: 'Margem de Segurança — barganhas com saúde financeira sólida e dividendos',
    criteria: [
      'P/L entre 0 e 15',
      'P/VP entre 0 e 1,5',
      'P/L × P/VP < 22,5',
      'Div. Yield > 0% (paga dividendos)',
      'Liq. Corrente > 2,0',
      'Dívida Bruta < Patrimônio Líquido',
    ],
  },
  greenblatt: {
    id: 'greenblatt',
    name: 'Joel Greenblatt',
    investor: 'Joel Greenblatt',
    philosophy: 'Magic Formula — empresas lucrativas e de qualidade a preços baratos',
    criteria: [
      'ROIC > 15% (qualidade)',
      'EV/EBITDA entre 0 e 10 (preço barato)',
      'Margem Líquida > 0% (lucro positivo)',
      'P/L > 0 (exclui empresas com prejuízo)',
    ],
  },
  buffett: {
    id: 'buffett',
    name: 'Buffett / Munger',
    investor: 'Warren Buffett & Charlie Munger',
    philosophy: 'Empresas excepcionais a preços justos — vantagem competitiva duradoura',
    criteria: [
      'ROE > 15%',
      'ROIC > 15%',
      'Margem Líquida > 15%',
      'Dívida/Patrimônio < 0,5× (conservador)',
      'Crescimento de Receita (5a) > 5%',
      'P/L entre 0 e 30',
    ],
  },
  lynch: {
    id: 'lynch',
    name: 'Peter Lynch',
    investor: 'Peter Lynch',
    philosophy: 'GARP — crescimento a preço justo: PEG < 1 (P/L ÷ cresc. receita)',
    criteria: [
      'P/L > 0 (empresa lucrativa)',
      'Crescimento Receita (5a) > 10%',
      'PEG Ratio < 1,0  [P/L ÷ cresc. receita]',
      'Margem Líquida > 0%',
      'Dívida/Patrimônio < 1,0',
    ],
  },
  fisher: {
    id: 'fisher',
    name: 'Philip Fisher',
    investor: 'Philip Fisher',
    philosophy: 'Crescimento extraordinário com margens altas e gestão eficiente do capital',
    criteria: [
      'Crescimento Receita (5a) > 15%',
      'Margem Líquida > 10%',
      'ROE > 10% (eficiência de capital)',
      'P/L > 0 (empresa lucrativa)',
      'Dívida/Patrimônio < 1,0',
    ],
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Utilitários
// ─────────────────────────────────────────────────────────────────────────────

function fillDefaults(data: Stock[]): Stock[] {
  return data.map(s => ({
    ...s,
    pl:            s.pl            || 0,
    pvp:           s.pvp           || 0,
    roe:           s.roe           || 0,
    roic:          s.roic          || 0,
    liq2meses:     s.liq2meses     || 0,
    divBrutPatrim: s.divBrutPatrim ?? 999,
    crescRec5a:    s.crescRec5a    || 0,
    evEbitda:      s.evEbitda      ?? 999,
    mrgLiq:        s.mrgLiq        ?? -999,
    liqCorr:       s.liqCorr       || 0,
    divYield:      s.divYield      || 0,
  }));
}

export function applyStrategy(data: Stock[], strategy: StrategyType): Stock[] {
  const filled = fillDefaults(data);
  switch (strategy) {
    case 'graham':     return filterGraham(filled);
    case 'greenblatt': return filterGreenblatt(filled);
    case 'buffett':    return filterBuffett(filled);
    case 'lynch':      return filterLynch(filled);
    case 'fisher':     return filterFisher(filled);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtros
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Benjamin Graham — "The Intelligent Investor" (cap. 14, investidor defensivo)
 *
 * Regras originais adaptadas para B3:
 * - P/L entre 0 e 15  (limite para o investidor defensivo)
 * - P/VP entre 0 e 1,5
 * - P/L × P/VP < 22,5  ("regra de ouro" do Graham)
 * - Dividend Yield > 0  (Graham exigia histórico de dividendos ininterruptos)
 * - Liquidez Corrente > 2,0  (Graham era rígido — min. 2,0 para defensivo)
 * - Dívida Bruta/Patrimônio < 1,0  (dívida não deve superar o PL)
 */
function filterGraham(data: Stock[]): Stock[] {
  return data.filter(s =>
    s.pl > 0 && s.pl < 15 &&
    s.pvp > 0 && s.pvp < 1.5 &&
    (s.pl * s.pvp) < 22.5 &&
    s.divYield > 0 &&
    s.liqCorr > 2.0 &&
    s.divBrutPatrim < 1.0 &&
    s.liq2meses > 500000,
  );
}

/**
 * Joel Greenblatt — "The Little Book That Beats the Market"
 *
 * Magic Formula: classifica por ROIC (qualidade) + Earnings Yield (preço).
 * Usamos EV/EBITDA como proxy do Earnings Yield (EV/EBIT seria mais fiel,
 * mas Fundamentus não disponibiliza EBIT isolado).
 * Greenblatt exclui explicitamente empresas financeiras (bancos/seguros)
 * e empresas sem lucro — adicionamos P/L > 0 e Mrg. Líq. > 0 como proxy.
 */
function filterGreenblatt(data: Stock[]): Stock[] {
  return data.filter(s =>
    s.roic > 15 &&
    s.evEbitda > 0 && s.evEbitda < 10 &&
    s.pl > 0 &&
    s.mrgLiq > 0 &&
    s.liq2meses > 500000,
  );
}

/**
 * Warren Buffett & Charlie Munger — Cartas aos acionistas / entrevistas
 *
 * Buffett quer empresas EXCEPCIONAIS: margens altas, retornos elevados,
 * pouca dívida e crescimento consistente. Ele paga mais caro por qualidade.
 * - ROIC e ROE: 15%+ (retorno consistente sobre capital — "moat" econômico)
 * - Margem Líquida > 15%  (Buffett ama margens altas e estáveis)
 * - Dívida/PL < 0,5  (muito conservador — empresa deve poder quitar dívida em ~2 anos)
 * - P/L até 30  (paga prêmio por qualidade, mas não exageradamente)
 */
function filterBuffett(data: Stock[]): Stock[] {
  return data.filter(s =>
    s.roe > 15 &&
    s.roic > 15 &&
    s.mrgLiq > 15 &&
    s.divBrutPatrim < 0.5 &&
    s.crescRec5a > 5 &&
    s.pl > 0 && s.pl < 30 &&
    s.liq2meses > 1000000,
  );
}

/**
 * Peter Lynch — "One Up on Wall Street" / "Beating the Street"
 *
 * GARP (Growth at a Reasonable Price). Métrica central: PEG Ratio.
 *
 * PEG original = P/L ÷ taxa de crescimento dos LUCROS (EPS).
 * Como o Fundamentus só disponibiliza crescimento de RECEITA (5a),
 * usamos Cresc. Rec.5a como proxy — sabendo que pode divergir do EPS growth.
 *
 * Lynch: PEG < 1 é bom; PEG < 0,5 é excelente.
 * Crescimento entre 15–25% era o "sweet spot" para Lynch; usamos > 10%
 * para não restringir demais o universo B3.
 */
function filterLynch(data: Stock[]): Stock[] {
  return data
    .map(s => ({
      ...s,
      peg: s.crescRec5a > 0 && s.pl > 0
        ? s.pl / s.crescRec5a
        : 999,
    }))
    .filter(s =>
      s.pl > 0 &&
      s.crescRec5a > 10 &&
      (s.peg ?? 999) > 0 && (s.peg ?? 999) < 1.0 &&
      s.mrgLiq > 0 &&
      s.divBrutPatrim < 1.0 &&
      s.liq2meses > 500000,
    );
}

/**
 * Philip Fisher — "Common Stocks and Uncommon Profits"
 *
 * Fisher é majoritariamente QUALITATIVO (gestão, P&D, cultura, "scuttlebutt").
 * Quantitativamente, buscamos proxies de seus princípios:
 * - Crescimento de receita alto e sustentado (> 15% ao ano por 5 anos)
 * - Margens altas — sinal de diferencial competitivo e pricing power
 * - ROE > 10%  — gestão eficiente do capital dos acionistas
 * - P/L positivo  — empresa deve estar gerando lucro
 * - Dívida controlada  — Fisher não gostava de empresas alavancadas
 */
function filterFisher(data: Stock[]): Stock[] {
  return data.filter(s =>
    s.crescRec5a > 15 &&
    s.mrgLiq > 10 &&
    s.roe > 10 &&
    s.pl > 0 &&
    s.divBrutPatrim < 1.0 &&
    s.liq2meses > 500000,
  );
}
