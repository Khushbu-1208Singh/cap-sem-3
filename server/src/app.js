import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import auth from './routes/auth.js';
import categories from './routes/categories.js';
import transactions from './routes/transactions.js';
import budgets from './routes/budgets.js';
import goals from './routes/goals.js';
import recurring from './routes/recurring.js';
import analytics from './routes/analytics.js';
import admin from './routes/admin.js';
import { errorHandler, notFound } from './middleware/error.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
const origins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '100kb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'chillar-api' }));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: true, legacyHeaders: false }), auth);
app.use('/api/categories', categories);
app.use('/api/transactions', transactions);
app.use('/api/budgets', budgets);
app.use('/api/goals', goals);
app.use('/api/recurring', recurring);
app.use('/api/analytics', analytics);
app.use('/api/admin', admin);

app.use(notFound);
app.use(errorHandler);

export default app;
