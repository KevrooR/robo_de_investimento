import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { fetchMarketNews, fetchTickerNews } from '../services/newsService';

export const newsRouter = Router();

newsRouter.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const news = await fetchMarketNews();
    res.json({ total: news.length, news });
  } catch (err) {
    next(err);
  }
});

newsRouter.get('/:ticker', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticker = z
      .string()
      .regex(/^[A-Z]{4}\d{1,2}$/, 'Ticker inválido')
      .parse(req.params.ticker.toUpperCase());

    const news = await fetchTickerNews(ticker);
    res.json({ ticker, total: news.length, news });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'INVALID_TICKER', message: err.errors[0].message });
      return;
    }
    next(err);
  }
});
