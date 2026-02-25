import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { getDb } from './db/connection.js';
import { authMiddleware } from './middleware/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import revenueRoutes from './routes/revenue.js';
import usersRoutes from './routes/users.js';
import dealsRoutes from './routes/deals.js';
import leadsRoutes from './routes/leads.js';
import authRoutes from './routes/auth.js';

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(cors({ origin: true }));
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  message: { error: 'Too many requests' },
});
app.use('/api', limiter);

app.use('/api/auth', authRoutes);

app.get('/health', async (_req, res) => {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });
    res.json({ ok: true, db: 'connected' });
  } catch (e) {
    res.status(503).json({ ok: false, db: 'disconnected' });
  }
});

app.use('/api/dashboard', authMiddleware, dashboardRoutes);
app.use('/api/revenue', authMiddleware, revenueRoutes);
app.use('/api/users', authMiddleware, usersRoutes);
app.use('/api/deals', authMiddleware, dealsRoutes);
app.use('/api/leads', authMiddleware, leadsRoutes);

app.use((_req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
});

async function main() {
  await getDb();
  app.listen(PORT, () => console.log(`Analytics API listening on http://localhost:${PORT}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
