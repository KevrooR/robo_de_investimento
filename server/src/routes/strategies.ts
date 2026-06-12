import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { fetchStockList } from '../services/fundamentusService';
import { applyStrategy, STRATEGY_INFO } from '../strategies';
import { StrategyType } from '../types';

export const strategiesRouter = Router();

const strategyEnum = z.enum(['graham', 'greenblatt', 'buffett', 'lynch', 'fisher']);

strategiesRouter.get('/', (_req: Request, res: Response) => {
  res.json({ strategies: Object.values(STRATEGY_INFO) });
});

strategiesRouter.get('/:strategy/filter', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const strategy = strategyEnum.parse(req.params.strategy) as StrategyType;
    const allStocks = await fetchStockList();
    const filtered = applyStrategy(allStocks, strategy);

    const info = STRATEGY_INFO[strategy];
    res.json({
      strategy: info,
      total: filtered.length,
      stocks: filtered,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      res.status(400).json({ error: 'INVALID_STRATEGY', message: 'Estratégia inválida' });
      return;
    }
    next(err);
  }
});
