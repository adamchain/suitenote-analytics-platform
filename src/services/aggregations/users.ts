import type { Document } from 'mongodb';
import { getDb } from '../../db/connection.js';
import { getCached, setCache, cacheKey } from '../cache.js';

const DATE_FIELD = 'createdAt';

export async function getUserMetrics(period: 'day' | 'week' | 'month' = 'month') {
  const key = cacheKey('users', { period });
  const cached = getCached<Awaited<ReturnType<typeof getUserMetrics>>>(key);
  if (cached) return cached;

  const db = await getDb();
  const col = db.collection('users');
  const format = period === 'day' ? '%Y-%m-%d' : period === 'week' ? '%Y-W%V' : '%Y-%m';

  const signupsPipeline: Document[] = [
    { $match: { [DATE_FIELD]: { $exists: true } } },
    { $group: { _id: { $dateToString: { format, date: '$' + DATE_FIELD } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } },
    { $project: { date: '$_id', count: 1, _id: 0 } },
  ];

  const signupsOverTime = (await col.aggregate(signupsPipeline).toArray()) as { date: string; count: number }[];
  const totalUsers = await col.countDocuments();

  const activeThreshold = new Date();
  activeThreshold.setDate(activeThreshold.getDate() - 30);
  const activeUsers = await col.countDocuments({
    $or: [
      { lastLoginAt: { $gte: activeThreshold } },
      { updatedAt: { $gte: activeThreshold } },
      { [DATE_FIELD]: { $gte: activeThreshold } },
    ],
  }).catch(() => totalUsers);

  const result = { signupsOverTime, activeUsers, totalUsers };
  setCache(key, result);
  return result;
}
