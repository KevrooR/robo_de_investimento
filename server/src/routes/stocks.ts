import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { fetchStockList, fetchStockDetails, clearCache } from '../services/fundamentusService';
import { fetchMultipleQuotes, fetchQuote } from '../services/brapiService';

export const stocksRouter = Router();

stocksRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const stocks = await fetchStockList();
    res.json({ total: stocks.length, stocks });
  } catch (err) {
    next(err);
  }
});

const tickerSchema = z.string().regex(/^[A-Z]{4}\d{1,2}$/, 'Ticker inválido');

stocksRouter.get('/:ticker', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticker = tickerSchema.parse(req.params.ticker.toUpperCase());
    const [details, quote] = await Promise.all([
      fetchStockDetails(ticker),
      fetchQuote(ticker),
    ]);
    if (!details && !quote) {
      res.status(404).json({ error: 'NOT_FOUND', message: `Ação ${ticker} não encontrada` });
      return;
    }
    res.json({ ticker, details, quote });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'INVALID_TICKER', message: err.errors[0].message });
      return;
    }
    next(err);
  }
});

stocksRouter.get('/:tickers/quotes', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const raw = req.params.tickers.toUpperCase().split(',').slice(0, 20);
    const valid = raw.filter(t => /^[A-Z]{4}\d{1,2}$/.test(t));
    const quotes = await fetchMultipleQuotes(valid);
    res.json({ quotes });
  } catch (err) {
    next(err);
  }
});

stocksRouter.post('/cache/clear', (_req: Request, res: Response) => {
  clearCache();
  res.json({ message: 'Cache limpo com sucesso' });
});
