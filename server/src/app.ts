import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { stocksRouter }     from './routes/stocks';
import { strategiesRouter } from './routes/strategies';
import { analysisRouter }   from './routes/analysis';
import { newsRouter }       from './routes/news';
import { rateLimiter }      from './middleware/rateLimiter';
import { errorHandler }     from './middleware/errorHandler';

export const app = express();

app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
    },
  },
}));

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',');
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS bloqueado'));
    }
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));

app.use(express.json({ limit: '512kb' }));
app.use(rateLimiter);

app.use('/api/stocks',     stocksRouter);
app.use('/api/strategies', strategiesRouter);
app.use('/api/analysis',   analysisRouter);
app.use('/api/news',       newsRouter);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(errorHandler);
