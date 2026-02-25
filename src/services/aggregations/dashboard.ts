import type { Document } from 'mongodb';
import { getDb } from '../../db/connection.js';
import { getCached, setCache, cacheKey } from '../cache.js';

export async function getDashboardOverview(): Promise<{
  totalUsers: number;
  totalOrganizations: number;
  totalRevenue: number;
  activeDeals: number;
  totalDeals: number;
  totalLeads: number;
}> {
  const key = cacheKey('dashboard', {});
  const cached = getCached<Awaited<ReturnType<typeof getDashboardOverview>>>(key);
  if (cached) return cached;

  const db = await getDb();

  const [usersCount, orgsCount, revenueResult, dealsResult, leadsCount] = await Promise.all([
    db.collection('users').countDocuments(),
    db.collection('organizations').countDocuments().catch(() => 0),
    getTotalRevenue(db),
    getDealsSummary(db),
    db.collection('leads').countDocuments().catch(() => 0),
  ]);

  const totalRevenue = revenueResult?.total ?? 0;
  const activeDeals = dealsResult?.active ?? 0;
  const totalDeals = dealsResult?.total ?? 0;

  const result = {
    totalUsers: usersCount,
    totalOrganizations: orgsCount,
    totalRevenue,
    activeDeals,
    totalDeals,
    totalLeads: leadsCount,
  };

  setCache(key, result);
  return result;
}

async function getTotalRevenue(db: Awaited<ReturnType<typeof getDb>>): Promise<{ total: number } | null> {
  const pipeline: Document[] = [
    { $match: { status: { $in: ['paid', 'completed', 'succeeded'] } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
    { $project: { _id: 0, total: 1 } },
  ];
  const payment = await db.collection('payments').aggregate(pipeline).next().catch(() => null);
  if (payment?.total != null) return payment;
  const invoice = await db.collection('invoices').aggregate(pipeline).next().catch(() => null);
  return invoice;
}

async function getDealsSummary(db: Awaited<ReturnType<typeof getDb>>): Promise<{ active: number; total: number }> {
  const stages = await db.collection('deals').aggregate<{ _id: string; count: number }>([
    { $group: { _id: '$stage', count: { $sum: 1 } } },
  ]).toArray();
  const closedStages = ['won', 'lost', 'closed'];
  const active = stages.filter((s) => !closedStages.includes((s._id ?? '').toLowerCase())).reduce((a, s) => a + s.count, 0);
  const total = stages.reduce((a, s) => a + s.count, 0);
  return { active, total };
}
