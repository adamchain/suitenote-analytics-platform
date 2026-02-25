import type { Document } from 'mongodb';
import { getDb } from '../../db/connection.js';
import { getCached, setCache, cacheKey } from '../cache.js';

const VALUE_FIELD = 'value';
const STAGE_FIELD = 'stage';

export async function getDealMetrics() {
  const key = cacheKey('deals', {});
  const cached = getCached<Awaited<ReturnType<typeof getDealMetrics>>>(key);
  if (cached) return cached;

  const db = await getDb();
  const col = db.collection('deals');

  const byStage = await col.aggregate<{ _id: string; count: number; value: number }>([
    { $group: { _id: { $ifNull: ['$' + STAGE_FIELD, 'Unknown'] }, count: { $sum: 1 }, value: { $sum: { $ifNull: ['$' + VALUE_FIELD, '$amount', 0] } } } },
    { $sort: { value: -1 } },
  ]).toArray();

  const dealsByStage = byStage.map((s) => ({ stage: s._id ?? 'Unknown', count: s.count, value: s.value }));

  const closedStages = ['won', 'lost', 'closed'];
  const wonStages = ['won', 'closed'];
  const pipelineValue = byStage.filter((s) => !closedStages.includes((s._id ?? '').toLowerCase())).reduce((a, s) => a + s.value, 0);
  const totalDeals = byStage.reduce((a, s) => a + s.count, 0);
  const wonDeals = byStage.filter((s) => wonStages.includes((s._id ?? '').toLowerCase())).reduce((a, s) => a + s.count, 0);
  const conversionRate = totalDeals > 0 ? (wonDeals / totalDeals) * 100 : 0;

  const sumPipeline: Document[] = [
    { $group: { _id: null, total: { $sum: { $ifNull: ['$' + VALUE_FIELD, '$amount', 0] } }, count: { $sum: 1 } } },
  ];
  const [agg] = await col.aggregate(sumPipeline).toArray();
  const totalValue = agg?.total ?? 0;
  const count = agg?.count ?? 0;
  const avgDealSize = count > 0 ? totalValue / count : 0;

  const result = { pipelineValue, conversionRate, avgDealSize, dealsByStage };
  setCache(key, result);
  return result;
}
