import { Router } from 'express';
import { getRevenueMetrics } from '../services/aggregations/revenue.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const period = (req.query.period as 'day' | 'week' | 'month') || 'month';
    const data = await getRevenueMetrics(period);
    res.json(data);
  } catch (e) {
    next(e);
  }
});

export default router;
