import { Router } from 'express';
import { getLeadMetrics } from '../services/aggregations/leads.js';

const router = Router();

router.get('/', async (_req, res, next) => {
  try {
    const data = await getLeadMetrics();
    res.json(data);
  } catch (e) {
    next(e);
  }
});

export default router;
