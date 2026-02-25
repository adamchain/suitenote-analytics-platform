import { Router } from 'express';
import { getDashboardOverview } from '../services/aggregations/dashboard.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await getDashboardOverview();
    res.json(data);
  } catch (e) {
    next(e);
  }
});

export default router;
