import { Router } from 'express';
import { getUserMetrics } from '../services/aggregations/users.js';

const router = Router();

router.get('/', async (req, res, next) => {
  try {
    const period = (req.query.period as 'day' | 'week' | 'month') || 'month';
    const data = await getUserMetrics(period);
    res.json(data);
  } catch (e) {
    next(e);
  }
});

export default router;
