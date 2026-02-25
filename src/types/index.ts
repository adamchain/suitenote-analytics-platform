import type { Request } from 'express';

export interface JwtPayload {
  sub: string;
  email?: string;
  role?: string;
  iat?: number;
  exp?: number;
}

export interface AuthRequest extends Request {
  user?: JwtPayload;
}

export interface DashboardOverview {
  totalUsers: number;
  totalOrganizations: number;
  totalRevenue: number;
  activeDeals: number;
  totalDeals: number;
  totalLeads: number;
}

export interface RevenueMetrics {
  mrr: number;
  arr: number;
  revenueByPeriod: { period: string; amount: number }[];
  paymentTrends: { date: string; count: number; amount: number }[];
}

export interface UserMetrics {
  signupsOverTime: { date: string; count: number }[];
  activeUsers: number;
  totalUsers: number;
}

export interface DealMetrics {
  pipelineValue: number;
  conversionRate: number;
  avgDealSize: number;
  dealsByStage: { stage: string; count: number; value: number }[];
}

export interface LeadMetrics {
  bySource: { source: string; count: number }[];
  conversionFunnel: { stage: string; count: number }[];
  avgTimeToConvert: number;
}
