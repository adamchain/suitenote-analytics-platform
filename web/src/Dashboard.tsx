import { useState, useEffect } from 'react';
import {
  dashboard as dashboardApi,
  revenue,
  users as usersApi,
  deals,
  leads,
  type DashboardOverview,
  type RevenueMetrics,
  type UserMetrics,
  type DealMetrics,
  type LeadMetrics,
} from './api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

const COLORS = ['#58a6ff', '#3fb950', '#d29922', '#a371f7', '#f85149'];

export default function Dashboard({ onLogout }: { onLogout: () => void }) {
  const [overview, setOverview] = useState<DashboardOverview | null>(null);
  const [revenueData, setRevenueData] = useState<RevenueMetrics | null>(null);
  const [userData, setUserData] = useState<UserMetrics | null>(null);
  const [dealData, setDealData] = useState<DealMetrics | null>(null);
  const [leadData, setLeadData] = useState<LeadMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'week' | 'month'>('month');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      dashboardApi.overview(),
      revenue.metrics(period),
      usersApi.metrics(period),
      deals.metrics(),
      leads.metrics(),
    ])
      .then(([o, r, u, d, l]) => {
        if (cancelled) return;
        setOverview(o);
        setRevenueData(r);
        setUserData(u);
        setDealData(d);
        setLeadData(l);
      })
      .catch(console.error)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [period]);

  if (loading && !overview) {
    return (
      <div style={styles.loading}>
        <p>Loading dashboard…</p>
      </div>
    );
  }

  return (
    <div style={styles.layout}>
      <header style={styles.header}>
        <h1 style={styles.headerTitle}>Analytics</h1>
        <div style={styles.headerRight}>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as 'week' | 'month')}
            style={styles.select}
          >
            <option value="week">By week</option>
            <option value="month">By month</option>
          </select>
          <button type="button" onClick={onLogout} style={styles.logout}>
            Sign out
          </button>
        </div>
      </header>

      <main style={styles.main}>
        {overview && (
          <section style={styles.cards}>
            <Card label="Users" value={overview.totalUsers} />
            <Card label="Organizations" value={overview.totalOrganizations} />
            <Card label="Revenue" value={formatCurrency(overview.totalRevenue)} />
            <Card label="Active deals" value={overview.activeDeals} />
            <Card label="Total deals" value={overview.totalDeals} />
            <Card label="Leads" value={overview.totalLeads} />
          </section>
        )}

        {revenueData && revenueData.paymentTrends?.length > 0 && (
          <Section title="Revenue over time">
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={revenueData.paymentTrends}>
                <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} tickFormatter={(v) => formatCurrency(v)} />
                <Tooltip formatter={(v: number) => [formatCurrency(v), 'Revenue']} contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="amount" stroke="var(--accent)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
            <p style={styles.meta}>MRR: {formatCurrency(revenueData.mrr)} · ARR: {formatCurrency(revenueData.arr)}</p>
          </Section>
        )}

        {userData && userData.signupsOverTime?.length > 0 && (
          <Section title="Signups over time">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={userData.signupsOverTime}>
                <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <p style={styles.meta}>Active users (30d): {userData.activeUsers} · Total: {userData.totalUsers}</p>
          </Section>
        )}

        {dealData && dealData.dealsByStage?.length > 0 && (
          <Section title="Deals by stage">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={dealData.dealsByStage} layout="vertical" margin={{ left: 80 }}>
                <XAxis type="number" stroke="var(--muted)" tickFormatter={(v) => formatCurrency(v)} />
                <YAxis type="category" dataKey="stage" stroke="var(--muted)" width={70} fontSize={12} />
                <Tooltip formatter={(v: number, name: string) => [name === 'value' ? formatCurrency(v) : v, name]} contentStyle={tooltipStyle} />
                <Bar dataKey="value" fill="var(--green)" radius={[0, 4, 4, 0]} name="Value" />
                <Bar dataKey="count" fill="var(--amber)" radius={[0, 4, 4, 0]} name="Count" />
              </BarChart>
            </ResponsiveContainer>
            <p style={styles.meta}>
              Pipeline value: {formatCurrency(dealData.pipelineValue)} · Conversion: {dealData.conversionRate.toFixed(1)}% · Avg deal: {formatCurrency(dealData.avgDealSize)}
            </p>
          </Section>
        )}

        {leadData && (leadData.bySource?.length > 0 || leadData.conversionFunnel?.length > 0) && (
          <section style={styles.twoCol}>
            {leadData.bySource?.length > 0 && (
              <Section title="Leads by source">
                <ResponsiveContainer width="100%" height={240}>
                  <PieChart>
                    <Pie
                      data={leadData.bySource}
                      dataKey="count"
                      nameKey="source"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ source, count }) => `${source}: ${count}`}
                    >
                      {leadData.bySource.map((_, i) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              </Section>
            )}
            {leadData.conversionFunnel?.length > 0 && (
              <Section title="Conversion funnel">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={leadData.conversionFunnel}>
                    <XAxis dataKey="stage" stroke="var(--muted)" fontSize={12} />
                    <YAxis stroke="var(--muted)" fontSize={12} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Bar dataKey="count" fill="var(--accent)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
                <p style={styles.meta}>Avg time to convert: {leadData.avgTimeToConvert} days</p>
              </Section>
            )}
          </section>
        )}

        {!loading && !overview && (
          <p style={styles.empty}>No data yet. Ensure MongoDB collections exist and aggregations match your schema.</p>
        )}
      </main>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string | number }) {
  return (
    <div style={styles.card}>
      <span style={styles.cardLabel}>{label}</span>
      <span style={styles.cardValue}>{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={styles.section}>
      <h2 style={styles.sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
}

const tooltipStyle: React.CSSProperties = {
  background: 'var(--surface)',
  border: '1px solid var(--border)',
  borderRadius: 8,
};

const styles: Record<string, React.CSSProperties> = {
  loading: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'var(--muted)',
  },
  layout: { minHeight: '100vh', paddingBottom: 48 },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 24px',
    borderBottom: '1px solid var(--border)',
    background: 'var(--surface)',
  },
  headerTitle: { margin: 0, fontSize: 20, fontWeight: 600 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  select: {
    padding: '8px 12px',
    borderRadius: 8,
    border: '1px solid var(--border)',
    background: 'var(--bg)',
    color: 'var(--text)',
    fontSize: 14,
  },
  logout: {
    padding: '8px 16px',
    borderRadius: 8,
    border: '1px solid var(--border)',
    background: 'transparent',
    color: 'var(--muted)',
    fontSize: 14,
    cursor: 'pointer',
  },
  main: { maxWidth: 1200, margin: '0 auto', padding: 24 },
  cards: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 16,
    marginBottom: 32,
  },
  card: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  cardLabel: { fontSize: 12, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.05em' },
  cardValue: { fontSize: 24, fontWeight: 700 },
  section: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    borderRadius: 12,
    padding: 24,
    marginBottom: 24,
  },
  sectionTitle: { margin: '0 0 20px', fontSize: 18, fontWeight: 600 },
  meta: { margin: '12px 0 0', fontSize: 13, color: 'var(--muted)' },
  twoCol: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 24,
  },
  empty: { color: 'var(--muted)', textAlign: 'center', padding: 48 },
};
