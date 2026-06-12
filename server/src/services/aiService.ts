import axios from 'axios';
import { Stock, StockDetails, StrategyType } from '../types';

const OLLAMA_URL   = process.env.OLLAMA_URL   || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3:latest';

interface AnalysisInput {
  papel: string;
  fundamentos: Stock;
  detalhes?: StockDetails | null;
  estrategia?: StrategyType;
}

export function buildPrompt(input: AnalysisInput): string {
  const f = input.fundamentos;
  const d = input.detalhes?.dadosEmpresa;

  const lines: string[] = [
    `Analise a ação **${input.papel}**${d?.empresa ? ` — ${d.empresa}` : ''} com base nos fundamentos abaixo.`,
    '',
  ];

  if (d) {
    lines.push('**Dados Empresariais:**');
    if (d.setor !== 'Não informado')       lines.push(`- Setor: ${d.setor}`);
    if (d.subsetor !== 'Não informado')    lines.push(`- Subsetor: ${d.subsetor}`);
    if (d.dataUltimoBalanco !== 'Não informado') lines.push(`- Último Balanço: ${d.dataUltimoBalanco}`);
    lines.push('');
  }

  lines.push(
    `**Valuation:**`,
    `- Cotação: R$ ${f.cotacao.toFixed(2)}`,
    `- P/L: ${f.pl.toFixed(2)}`,
    `- P/VP: ${f.pvp.toFixed(2)}`,
    `- EV/EBITDA: ${f.evEbitda.toFixed(2)}`,
    '',
    `**Rentabilidade:**`,
    `- ROE: ${f.roe.toFixed(2)}%`,
    `- ROIC: ${f.roic.toFixed(2)}%`,
    `- Margem Líquida: ${f.mrgLiq.toFixed(2)}%`,
    `- Margem EBIT: ${f.mrgEbit.toFixed(2)}%`,
    '',
    `**Saúde Financeira:**`,
    `- Dívida/Patrimônio: ${f.divBrutPatrim.toFixed(2)}x`,
    `- Liquidez Corrente: ${f.liqCorr.toFixed(2)}`,
    '',
    `**Crescimento:**`,
    `- Receita (5 anos): ${f.crescRec5a.toFixed(2)}%`,
    `- Dividend Yield: ${f.divYield.toFixed(2)}%`,
  );

  if (input.estrategia) {
    lines.push('', `*Esta ação foi selecionada pelo filtro da estratégia: ${input.estrategia}.*`);
  }

  lines.push(
    '',
    'Forneça uma análise em português do Brasil contendo:',
    '1. **Pontos Fortes** — o que os números indicam de positivo',
    '2. **Riscos e Fragilidades** — alertas importantes',
    '3. **Contexto Setorial** — breve comparação com o setor',
    '4. **Recomendação** — Compra / Neutro / Venda com justificativa clara',
    '',
    'Seja objetivo, direto e use os dados apresentados como base.',
  );

  return lines.join('\n');
}

export async function analyzeWithOllama(input: AnalysisInput): Promise<string> {
  const prompt = buildPrompt(input);

  const response = await axios.post(
    `${OLLAMA_URL}/api/generate`,
    {
      model: OLLAMA_MODEL,
      prompt,
      stream: false,
      options: { temperature: 0.7, num_predict: 1200 },
    },
    { timeout: 300000 },
  );

  return (response.data as { response: string }).response;
}

export async function streamWithOllama(
  input: AnalysisInput,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (err: string) => void,
): Promise<void> {
  const prompt = buildPrompt(input);

  try {
    const response = await axios.post(
      `${OLLAMA_URL}/api/generate`,
      {
        model: OLLAMA_MODEL,
        prompt,
        stream: true,
        options: { temperature: 0.7, num_predict: 1200 },
      },
      { responseType: 'stream', timeout: 300000 },
    );

    await new Promise<void>((resolve, reject) => {
      let buffer = '';

      (response.data as NodeJS.ReadableStream).on('data', (chunk: Buffer) => {
        buffer += chunk.toString();
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          try {
            const json = JSON.parse(trimmed) as { response?: string; done?: boolean };
            if (json.response) onToken(json.response);
            if (json.done) { onDone(); resolve(); }
          } catch { /* partial JSON, ignore */ }
        }
      });

      (response.data as NodeJS.ReadableStream).on('end', () => { onDone(); resolve(); });
      (response.data as NodeJS.ReadableStream).on('error', (err: Error) => { onError(err.message); reject(err); });
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro desconhecido';
    onError(msg);
    throw err;
  }
}

export async function checkOllamaStatus(): Promise<{ online: boolean; models: string[] }> {
  try {
    const res = await axios.get(`${OLLAMA_URL}/api/tags`, { timeout: 3000 });
    const models: string[] = (res.data?.models || []).map((m: any) => m.name as string);
    return { online: true, models };
  } catch {
    return { online: false, models: [] };
  }
}
