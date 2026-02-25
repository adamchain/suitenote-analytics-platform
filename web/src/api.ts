const API = '/api';

function getToken(): string | null {
  return localStorage.getItem('analytics_token');
}

export function setToken(token: string): void {
  localStorage.setItem('analytics_token', token);
}

export function clearToken(): void {
  localStorage.removeItem('analytics_token');
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getToken();
  const res = await fetch(API + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options?.headers,
    },
  });
  if (res.status === 401) {
    clearToken();
    window.dispatchEvent(new Event('auth:logout'));
    throw new Error('Unauthorized');
  }
  if (!res.ok) throw new Error(await res.text().catch(() => res.statusText));
  return res.json();
}

export async function login(password: string): Promise<{ token: string }> {
  return fetchApi<{ token: string }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export const dashboard = {
  overview: () => fetchApi<DashboardOverview>('/dashboard'),
};

export const revenue = {
  metrics: (period?: string) => fetchApi<RevenueMetrics>('/revenue' + (period ? `?period=${period}` : '')),
};

export const users = {
  metrics: (period?: string) => fetchApi<UserMetrics>('/users' + (period ? `?period=${period}` : '')),
};

export const deals = {
  metrics: () => fetchApi<DealMetrics>('/deals'),
};

export const leads = {
  metrics: () => fetchApi<LeadMetrics>('/leads'),
};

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
