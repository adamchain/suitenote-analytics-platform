import { Router } from 'express';
import { getDealMetrics } from '../services/aggregations/deals.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await getDealMetrics();
    res.json(data);
  } catch (e) {
    next(e);
  }
});

export default router;
