import type { Document } from 'mongodb';
import { getDb } from '../../db/connection.js';
import { getCached, setCache, cacheKey } from '../cache.js';

const SOURCE_FIELD = 'source';
const STATUS_FIELD = 'status';
const CREATED_FIELD = 'createdAt';
const CONVERTED_FIELD = 'convertedAt';

export async function getLeadMetrics() {
  const key = cacheKey('leads', {});
  const cached = getCached<Awaited<ReturnType<typeof getLeadMetrics>>>(key);
  if (cached) return cached;

  const db = await getDb();
  const col = db.collection('leads');

  const bySource = await col.aggregate<{ _id: string; count: number }>([
    { $group: { _id: { $ifNull: ['$' + SOURCE_FIELD, 'Unknown'] }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]).toArray();
  const bySourceList = bySource.map((s) => ({ source: s._id ?? 'Unknown', count: s.count }));

  const funnel = await col.aggregate<{ _id: string; count: number }>([
    { $group: { _id: { $ifNull: ['$' + STATUS_FIELD, 'New'] }, count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]).toArray();
  const conversionFunnel = funnel.map((s) => ({ stage: s._id ?? 'Unknown', count: s.count }));

  const timeToConvert = await col.aggregate<{ avgMs: number }>([
    { $match: { [CONVERTED_FIELD]: { $exists: true, $ne: null } } },
    { $project: { ms: { $subtract: ['$' + CONVERTED_FIELD, '$' + CREATED_FIELD] } } },
    { $group: { _id: null, avgMs: { $avg: '$ms' } } },
  ]).next();
  const avgMs = timeToConvert?.avgMs ?? 0;
  const avgTimeToConvert = Math.round(avgMs / (1000 * 60 * 60 * 24)); // days

  const result = { bySource: bySourceList, conversionFunnel, avgTimeToConvert };
  setCache(key, result);
  return result;
}
