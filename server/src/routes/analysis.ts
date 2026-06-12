import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { fetchStockList, fetchStockDetails } from '../services/fundamentusService';
import { analyzeWithOllama, streamWithOllama, checkOllamaStatus } from '../services/aiService';
import { analysisLimiter } from '../middleware/rateLimiter';
import { StrategyType } from '../types';

export const analysisRouter = Router();

const analyzeSchema = z.object({
  ticker:    z.string().regex(/^[A-Z]{4}\d{1,2}$/, 'Ticker inválido'),
  strategy:  z.enum(['graham', 'greenblatt', 'buffett', 'lynch', 'fisher']).optional(),
});

analysisRouter.get('/status', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const status = await checkOllamaStatus();
    res.json(status);
  } catch (err) {
    next(err);
  }
});

const streamQuerySchema = z.object({
  ticker:   z.string().regex(/^[A-Z]{4}\d{1,2}$/, 'Ticker inválido'),
  strategy: z.enum(['graham', 'greenblatt', 'buffett', 'lynch', 'fisher']).optional(),
});

analysisRouter.get('/stream', analysisLimiter, async (req: Request, res: Response) => {
  const parse = streamQuerySchema.safeParse({
    ticker:   (req.query.ticker as string)?.toUpperCase(),
    strategy: req.query.strategy,
  });

  if (!parse.success) {
    res.status(400).json({ error: 'VALIDATION_ERROR', message: parse.error.errors[0].message });
    return;
  }

  const { ticker, strategy } = parse.data;

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (payload: object) => res.write(`data: ${JSON.stringify(payload)}\n\n`);

  try {
    const status = await checkOllamaStatus();
    if (!status.online) {
      send({ error: 'Ollama não está disponível. Inicie com: ollama serve' });
      res.end();
      return;
    }

    const [allStocks, details] = await Promise.all([
      fetchStockList(),
      fetchStockDetails(ticker),
    ]);

    const fundamentos = allStocks.find(s => s.papel === ticker);
    if (!fundamentos) {
      send({ error: `Ação ${ticker} não encontrada na base do Fundamentus` });
      res.end();
      return;
    }

    await streamWithOllama(
      { papel: ticker, fundamentos, detalhes: details, estrategia: strategy as StrategyType | undefined },
      (token) => send({ token }),
      ()      => { send({ done: true, timestamp: new Date().toISOString() }); res.end(); },
      (err)   => { send({ error: err }); res.end(); },
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Erro interno';
    send({ error: msg });
    res.end();
  }
});

analysisRouter.post('/', analysisLimiter, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { ticker, strategy } = analyzeSchema.parse({
      ticker:   (req.body.ticker as string)?.toUpperCase(),
      strategy: req.body.strategy,
    });

    const status = await checkOllamaStatus();
    if (!status.online) {
      res.status(503).json({
        error:   'OLLAMA_OFFLINE',
        message: 'Ollama não está disponível. Inicie o serviço e tente novamente.',
      });
      return;
    }

    const [allStocks, details] = await Promise.all([
      fetchStockList(),
      fetchStockDetails(ticker),
    ]);

    const fundamentos = allStocks.find(s => s.papel === ticker);
    if (!fundamentos) {
      res.status(404).json({ error: 'NOT_FOUND', message: `Ação ${ticker} não encontrada` });
      return;
    }

    const analise = await analyzeWithOllama({
      papel: ticker,
      fundamentos,
      detalhes: details,
      estrategia: strategy as StrategyType | undefined,
    });

    res.json({
      papel:     ticker,
      analise,
      estrategia: strategy,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'VALIDATION_ERROR', message: err.errors[0].message });
      return;
    }
    next(err);
  }
});
