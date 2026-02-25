import type { Document } from 'mongodb';
import { getDb } from '../../db/connection.js';
import { getCached, setCache, cacheKey } from '../cache.js';

const AMOUNT_FIELD = 'amount';
const DATE_FIELD = 'createdAt';

export async function getRevenueMetrics(period: 'day' | 'week' | 'month' = 'month') {
  const key = cacheKey('revenue', { period });
  const cached = getCached<Awaited<ReturnType<typeof getRevenueMetrics>>>(key);
  if (cached) return cached;

  const db = await getDb();
  const matchStatus = { status: { $in: ['paid', 'completed', 'succeeded'] } };

  const format = period === 'day' ? '%Y-%m-%d' : period === 'week' ? '%Y-W%V' : '%Y-%m';
  const pipeline: Document[] = [
    { $match: matchStatus },
    { $addFields: { date: { $dateToString: { format, date: { $ifNull: ['$' + DATE_FIELD, '$date', '$paidAt'] } } } } },
    { $group: { _id: '$date', amount: { $sum: '$' + AMOUNT_FIELD }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { period: '$_id', amount: 1, count: 1, _id: 0 } },
  ];

  let revenueByPeriod: { period: string; amount: number; count?: number }[] = [];
  let paymentTrends: { date: string; count: number; amount: number }[] = [];

  const payments = db.collection('payments');
  const cursor = payments.aggregate(pipeline);
  revenueByPeriod = (await cursor.toArray()) as typeof revenueByPeriod;
  paymentTrends = revenueByPeriod.map((r) => ({ date: r.period, count: r.count ?? 0, amount: r.amount }));

  const totalPipeline: Document[] = [
    { $match: matchStatus },
    { $group: { _id: null, total: { $sum: '$' + AMOUNT_FIELD } } },
  ];
  const [{ total: totalAmount = 0 } = {}] = await payments.aggregate(totalPipeline).toArray();

  const mrr = period === 'month' && revenueByPeriod.length ? (revenueByPeriod[revenueByPeriod.length - 1]?.amount ?? 0) : totalAmount / 12;
  const arr = mrr * 12;

  const result = { mrr, arr, revenueByPeriod, paymentTrends };
  setCache(key, result);
  return result;
}
