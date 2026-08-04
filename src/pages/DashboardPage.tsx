import { useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer, CartesianGrid } from 'recharts';
import { TrendingUp, Users, UserCheck, Briefcase, DollarSign, Plus, RefreshCw, Building2, TicketCheck, CheckSquare } from 'lucide-react';
import { useDashboardKPIs, useSalesReport, useLeadsReport, useRefreshReports } from '@/hooks/useReports';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { reportsApi } from '@/api/reports';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

const LEAD_SOURCE_COLORS = ['#2563eb', '#60a5fa', '#93c5fd', '#3b82f6', '#bfdbfe'];

// Parse month string to short label
function parseMonthLabel(month: string): string {
  try {
    const date = new Date(month);
    if (!isNaN(date.getTime())) return date.toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    const parts = month.split('-');
    if (parts.length >= 2) {
      const n = parseInt(parts[1], 10);
      if (n >= 1 && n <= 12) return new Date(2000, n - 1, 1).toLocaleDateString('en-US', { month: 'short' }).toUpperCase();
    }
  } catch {}
  return month.slice(0, 3).toUpperCase();
}

export function DashboardPage() {
  const navigate = useNavigate();
  const canWriteLeads = usePermission('leads:write');
  const { currencySymbol } = useCurrency();
  const [dateRange, setDateRange] = useState<{ start_date?: string; end_date?: string; preset: string }>({ preset: 'all' });

  const { data: kpis, isLoading: kpisLoading, error: kpisError, refetch } = useDashboardKPIs(dateRange);
  const { data: salesData, isLoading: salesLoading } = useSalesReport(dateRange);
  const { data: leadsData, isLoading: leadsLoading } = useLeadsReport(dateRange);
  const refreshMutation = useRefreshReports();

  const revenueChartData = (salesData?.trends ?? []).slice(-6).map(t => ({
    month: parseMonthLabel(t.month ?? ''),
    value: Number(t.revenue) || 0,
  }));

  const leadSourceChartData = (leadsData?.sources ?? []).slice(0, 5).map((s, i) => ({
    name: s.source || 'Unknown',
    value: s.count || 0,
    color: LEAD_SOURCE_COLORS[i] ?? '#9ca3af',
  }));

  const totalLeads = leadSourceChartData.reduce((s, x) => s + x.value, 0);

  const handleRefresh = async () => {
    await reportsApi.refresh();
    await refetch();
    toast.success('Dashboard refreshed');
  };

  if (kpisError) return (
    <div style={{ padding: 48, textAlign: 'center' }}>
      <div style={{ color: '#dc2626', marginBottom: 12 }}>Failed to load dashboard data.</div>
      <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
    </div>
  );

  // ── Shared dark-mode-aware styles ────────────────────────────────────────
  const card: React.CSSProperties = {
    background: 'var(--crm-card-bg)',
    border: '1px solid var(--crm-border)',
    borderRadius: 12,
    overflow: 'hidden',
  };
  const cardHeader: React.CSSProperties = {
    padding: '14px 20px',
    borderBottom: '1px solid var(--crm-border)',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  };
  const cardTitle: React.CSSProperties = {
    fontSize: 14, fontWeight: 700, color: 'var(--crm-text-primary)',
  };
  const textPrimary: React.CSSProperties = { color: 'var(--crm-text-primary)' };
  const textSecondary: React.CSSProperties = { color: 'var(--crm-text-secondary)' };
  const textMuted: React.CSSProperties = { color: 'var(--crm-text-muted)' };
  const skeletonBg = 'var(--crm-bg-tertiary)';

  const statCards = [
    { label: 'Total Leads',      value: kpis?.total_leads,      icon: <Users size={18} color="#2563eb" />,    accent: '#eff6ff',  accentDark: 'rgba(37,99,235,0.15)' },
    { label: 'Active Customers', value: kpis?.total_customers,  icon: <UserCheck size={18} color="#059669" />, accent: '#ecfdf5',  accentDark: 'rgba(5,150,105,0.15)' },
    { label: 'Open Deals',       value: kpis?.open_deals,       icon: <Briefcase size={18} color="#7c3aed" />, accent: '#f5f3ff',  accentDark: 'rgba(124,58,237,0.15)' },
    { label: 'Total Revenue',    value: kpis?.total_revenue,    icon: <DollarSign size={18} color="#dc2626" />,accent: '#fef2f2',  accentDark: 'rgba(220,38,38,0.15)',   isCurrency: true },
  ];

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Dashboard</h1>
          <p className="crm-page-subtitle">Real-time performance metrics and CRM activity.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={handleRefresh} disabled={refreshMutation.isPending}>
            <RefreshCw size={14} style={{ animation: refreshMutation.isPending ? 'spin 1s linear infinite' : 'none' }} />
            Refresh
          </button>
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
          {canWriteLeads && (
            <button className="crm-btn crm-btn-primary" onClick={() => navigate('/leads?new=true')}>
              <Plus size={14} /> New Lead
            </button>
          )}
        </div>
      </div>

      {/* ── KPI stat cards ─────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {statCards.map(s => (
          <div key={s.label} style={{ ...card, padding: '18px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <span style={{ fontSize: 11, fontWeight: 700, ...textMuted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.label}</span>
              <div style={{ width: 34, height: 34, borderRadius: 9, background: `var(--crm-bg-tertiary)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {s.icon}
              </div>
            </div>
            {kpisLoading
              ? <div style={{ height: 28, width: 90, background: skeletonBg, borderRadius: 6 }} />
              : <div style={{ fontSize: 26, fontWeight: 800, ...textPrimary, letterSpacing: '-0.5px' }}>
                  {s.isCurrency
                    ? `${currencySymbol}${Number(s.value ?? 0).toLocaleString()}`
                    : (s.value?.toLocaleString() ?? '0')}
                </div>
            }
          </div>
        ))}
      </div>

      {/* ── Charts row ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginBottom: 24 }}>

        {/* Sales Trend */}
        <div style={card}>
          <div style={{ ...cardHeader, background: 'linear-gradient(135deg, #1e40af 0%, #2563eb 100%)', borderBottom: 'none' }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: 'white' }}>Sales Trend</span>
            <TrendingUp size={16} color="rgba(255,255,255,0.8)" />
          </div>
          <div style={{ padding: '20px 16px 16px', background: 'var(--crm-card-bg)' }}>
            {salesLoading ? (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', ...textMuted, fontSize: 13 }}>Loading chart…</div>
            ) : revenueChartData.length === 0 ? (
              <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', ...textMuted, fontSize: 13 }}>No sales data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={revenueChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--crm-border)" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--crm-text-muted)' }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--crm-text-muted)' }} tickFormatter={v => `${currencySymbol}${Number(v) >= 1000 ? `${(Number(v)/1000).toFixed(0)}k` : v}`} />
                  <Tooltip
                    contentStyle={{ background: 'var(--crm-card-bg)', border: '1px solid var(--crm-border)', borderRadius: 8, fontSize: 12 }}
                    labelStyle={{ color: 'var(--crm-text-primary)', fontWeight: 600 }}
                    formatter={(v: any) => [`${currencySymbol}${Number(v).toLocaleString()}`, 'Revenue']}
                  />
                  <Area type="monotone" dataKey="value" stroke="#2563eb" strokeWidth={2.5} fill="url(#revGrad)" activeDot={{ r: 5, stroke: '#2563eb', strokeWidth: 2, fill: 'var(--crm-card-bg)' }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Lead Sources donut */}
        <div style={card}>
          <div style={cardHeader}><span style={cardTitle}>Lead Sources</span></div>
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            {leadsLoading ? (
              <div style={{ height: 160, display: 'flex', alignItems: 'center', ...textMuted, fontSize: 13 }}>Loading…</div>
            ) : leadSourceChartData.length === 0 ? (
              <div style={{ height: 160, display: 'flex', alignItems: 'center', ...textMuted, fontSize: 13 }}>No data yet</div>
            ) : (
              <>
                <div style={{ position: 'relative', width: 150, height: 150 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={leadSourceChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={68} dataKey="value" strokeWidth={0}>
                        {leadSourceChartData.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                    <div style={{ fontSize: 18, fontWeight: 800, ...textPrimary }}>{totalLeads}</div>
                    <div style={{ fontSize: 10, ...textMuted, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Leads</div>
                  </div>
                </div>
                <div style={{ width: '100%', marginTop: 14, display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {leadSourceChartData.map(s => (
                    <div key={s.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 9, height: 9, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
                        <span style={{ fontSize: 12, ...textSecondary }}>{s.name}</span>
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 700, ...textPrimary }}>{s.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Bottom row ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Recent Activities */}
        <div style={card}>
          <div style={cardHeader}>
            <span style={cardTitle}>Recent Activities</span>
            <button style={{ fontSize: 12, color: '#2563eb', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer' }} onClick={() => navigate('/activities')}>View All</button>
          </div>
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {kpisLoading ? (
              <div style={{ ...textMuted, fontSize: 13, textAlign: 'center', padding: '12px 0' }}>Loading…</div>
            ) : (kpis?.recent_activities ?? []).length === 0 ? (
              <div style={{ ...textMuted, fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No recent activities</div>
            ) : (
              (kpis?.recent_activities ?? []).slice(0, 5).map((a: any) => (
                <div key={a.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'var(--crm-bg-tertiary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, flexShrink: 0 }}>
                    {a.type === 'Call' ? '📞' : a.type === 'Email' ? '✉️' : a.type === 'Meeting' ? '🤝' : '📝'}
                  </div>
                  <div>
                    <div style={{ fontSize: 13, ...textPrimary }}>
                      <span style={{ fontWeight: 600 }}>{a.type}</span>{a.description ? ` — ${a.description}` : ''}
                    </div>
                    <div style={{ fontSize: 11, ...textMuted, marginTop: 2 }}>
                      {a.created_at ? new Date(a.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Summary */}
        <div style={card}>
          <div style={cardHeader}><span style={cardTitle}>Quick Summary</span></div>
          <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[
              { label: 'Total Companies',  value: kpis?.total_companies, icon: <Building2 size={15} color="#6b7280" />,  link: '/companies' },
              { label: 'Open Tickets',     value: kpis?.open_tickets,    icon: <TicketCheck size={15} color="#6b7280" />, link: '/tickets' },
              { label: 'Upcoming Tasks',   value: kpis?.upcoming_tasks,  icon: <CheckSquare size={15} color="#6b7280" />, link: '/tasks' },
            ].map(item => (
              <div key={item.label} onClick={() => navigate(item.link)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px', borderRadius: 10, cursor: 'pointer', transition: 'background 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.background = 'var(--crm-bg-secondary)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {item.icon}
                  <span style={{ fontSize: 13.5, ...textSecondary }}>{item.label}</span>
                </div>
                <span style={{ fontSize: 16, fontWeight: 800, ...textPrimary }}>
                  {kpisLoading ? '—' : (item.value?.toLocaleString() ?? '0')}
                </span>
              </div>
            ))}
            <div style={{ borderTop: '1px solid var(--crm-border)', marginTop: 10, paddingTop: 14, display: 'flex', gap: 10 }}>
              <button className="crm-btn crm-btn-primary" style={{ flex: 1 }} onClick={() => navigate('/leads?new=true')}>
                <Plus size={13} /> New Lead
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ flex: 1 }} onClick={() => navigate('/deals')}>
                View Deals
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
