import { useState } from 'react';
import { Download, RefreshCw, Loader2, AlertCircle, X } from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, Cell, PieChart, Pie,
} from 'recharts';
import {
  useDashboardKPIs, useSalesReport, useLeadsReport,
  useSupportReport, useFinanceReport,
} from '@/hooks/useReports';
import { useScheduledReports, useCreateScheduledReport, useDeleteScheduledReport } from '@/hooks/useScheduledReports';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { reportsApi } from '@/api/reports';
import { toast } from 'sonner';

const TABS = ['Dashboard', 'Sales', 'Leads', 'Finance', 'Support', 'Scheduled'] as const;
type Tab = typeof TABS[number];

const SOURCE_COLORS = ['#2563eb', '#60a5fa', '#bfdbfe', '#93c5fd', '#3b82f6'];

// ── Sub-components ───────────────────────────────────────────────────────────

function LoadingPane() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 200, gap: 10, color: '#9ca3af' }}>
      <Loader2 size={20} className="animate-spin" /> Loading...
    </div>
  );
}

function ErrorPane({ onRetry }: { onRetry?: () => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minHeight: 200, justifyContent: 'center' }}>
      <AlertCircle size={32} color="#dc2626" />
      <span style={{ color: '#374151', fontWeight: 600 }}>Failed to load report data</span>
      {onRetry && (
        <button className="crm-btn crm-btn-ghost" onClick={onRetry}>
          <RefreshCw size={14} /> Retry
        </button>
      )}
    </div>
  );
}

function StatCard({ label, value, sub, subColor }: { label: string; value: string | number; sub?: string; subColor?: string }) {
  return (
    <div className="crm-stat-card">
      <div className="crm-stat-label">{label}</div>
      <div className="crm-stat-value" style={{ fontSize: 28, marginTop: 8 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: subColor ?? '#6b7280', marginTop: 6 }}>{sub}</div>}
    </div>
  );
}

function ScheduledTab({ data, loading, error, onOpenModal, onDelete, canWrite }: {
  data: any[];
  loading: boolean;
  error: any;
  onOpenModal: () => void;
  onDelete: (id: string) => void;
  canWrite: boolean;
}) {
  if (loading) return <LoadingPane />;
  if (error) return <ErrorPane />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 style={{ fontSize: 14, fontWeight: 600, color: '#111827', marginBottom: 4 }}>Scheduled Reports</h3>
          <p style={{ fontSize: 12, color: '#6b7280' }}>Automate report delivery to your inbox</p>
        </div>
        {canWrite && (
          <button
            className="crm-btn crm-btn-primary"
            onClick={onOpenModal}
            style={{ fontSize: 13, padding: '8px 16px' }}
          >
            <Download size={14} style={{ marginRight: 6 }} /> New Schedule
          </button>
        )}
      </div>

      {data.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', border: '2px dashed #d1d5db', borderRadius: 12, background: '#f9fafb' }}>
          <Download size={48} color="#9ca3af" style={{ marginBottom: 12 }} />
          <div style={{ fontSize: 14, color: '#6b7280', marginBottom: 4 }}>No scheduled reports yet</div>
          <div style={{ fontSize: 12, color: '#9ca3af' }}>Automate a weekly sales summary to your inbox</div>
        </div>
      ) : (
        <div className="crm-card">
          <div className="crm-card-body">
            <table className="crm-table">
              <thead>
                <tr><th>NAME</th><th>REPORT TYPE</th><th>FREQUENCY</th><th>RECIPIENTS</th><th>NEXT RUN</th><th>STATUS</th><th>ACTIONS</th></tr>
              </thead>
              <tbody>
                {data.map((report: any) => (
                  <tr key={report.id}>
                    <td style={{ fontWeight: 500 }}>{report.name}</td>
                    <td style={{ textTransform: 'capitalize' }}>{report.report_type}</td>
                    <td style={{ textTransform: 'capitalize' }}>{report.frequency}</td>
                    <td style={{ color: '#6b7280', fontSize: 12 }}>
                      {Array.isArray(report.recipients) ? report.recipients.join(', ') : '—'}
                    </td>
                    <td style={{ color: '#6b7280' }}>
                      {report.next_run_at ? new Date(report.next_run_at).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <span style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: '2px 8px',
                        borderRadius: 20,
                        background: report.is_active ? '#dcfce7' : '#f3f4f6',
                        color: report.is_active ? '#16a34a' : '#6b7280',
                      }}>
                        {report.is_active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td>
                      <button
                        className="crm-btn crm-btn-ghost"
                        onClick={() => onDelete(report.id)}
                        style={{ padding: '4px 8px', fontSize: 12, color: '#dc2626' }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const canRead = usePermission('reports:read');
  const canWrite = usePermission('reports:write');
  const { currencySymbol } = useCurrency();
  const [activeTab, setActiveTab] = useState<Tab>('Dashboard');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleReportType, setScheduleReportType] = useState<'dashboard' | 'sales' | 'leads' | 'support' | 'finance'>('dashboard');
  const [scheduleFrequency, setScheduleFrequency] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [scheduleName, setScheduleName] = useState('');
  const [scheduleEmails, setScheduleEmails] = useState('');

  const dateRange = { start_date: startDate || undefined, end_date: endDate || undefined };

  const kpis   = useDashboardKPIs(dateRange);
  const sales  = useSalesReport(dateRange);
  const leads  = useLeadsReport(dateRange);
  const support = useSupportReport(dateRange);
  const finance = useFinanceReport(dateRange);
  const scheduledReports = useScheduledReports();
  const createScheduledReport = useCreateScheduledReport();
  const deleteScheduledReport = useDeleteScheduledReport();

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await reportsApi.refresh();
      kpis.refetch();
      sales.refetch();
      leads.refetch();
      support.refetch();
      finance.refetch();
      toast.success('Reports refreshed');
    } catch {
      toast.error('Failed to refresh reports');
    } finally {
      setRefreshing(false);
    }
  };

  const handleExport = async () => {
    try {
      let endpoint = '';
      let filename = '';
      
      switch (activeTab) {
        case 'Dashboard':
          endpoint = '/reports/dashboard/export';
          filename = 'dashboard-report.csv';
          break;
        case 'Sales':
          endpoint = '/reports/sales/export';
          filename = 'sales-report.csv';
          break;
        case 'Leads':
          endpoint = '/reports/leads/export';
          filename = 'leads-report.csv';
          break;
        case 'Finance':
          endpoint = '/reports/finance/export';
          filename = 'finance-report.csv';
          break;
        case 'Support':
          endpoint = '/reports/support/export';
          filename = 'support-report.csv';
          break;
        default:
          toast.error('Unknown report type');
          return;
      }

      const params: any = {};
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const response = await reportsApi.export(endpoint, params);
      const blob = new Blob([response], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success('Report exported successfully');
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Failed to export report');
    }
  };

  const handleCreateScheduledReport = () => {
    if (!scheduleName.trim()) {
      return toast.error('Please enter a report name');
    }
    const recipients = scheduleEmails
      .split(',')
      .map((e) => e.trim())
      .filter(Boolean);
    if (recipients.length === 0) {
      return toast.error('Please enter at least one recipient email');
    }
    createScheduledReport.mutate({
      name: scheduleName,
      report_type: scheduleReportType,
      frequency: scheduleFrequency,
      recipients,
    }, {
      onSuccess: () => {
        setShowScheduleModal(false);
        setScheduleName('');
        setScheduleEmails('');
      },
    });
  };

  const handleDeleteScheduledReport = (id: string) => {
    if (!confirm('Are you sure you want to delete this scheduled report?')) return;
    deleteScheduledReport.mutate(id);
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Reports. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Reports & Analytics</h1>
          <p className="crm-page-subtitle">Business performance insights across all modules.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input 
              type="date" 
              value={startDate} 
              onChange={e => setStartDate(e.target.value)}
              style={{ border: '1px solid #d1d5db', borderRadius: 6, padding: '6px 10px', fontSize: 13 }} 
            />
            <span style={{ fontSize: 12, color: '#6b7280' }}>to</span>
            <input 
              type="date" 
              value={endDate} 
              onChange={e => setEndDate(e.target.value)}
              style={{ border: '1px solid #d1d5db', borderRadius: 6, padding: '6px 10px', fontSize: 13 }} 
            />
          </div>
          <button className="crm-btn crm-btn-ghost" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={handleExport}>
              <Download size={14} /> Export
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb', marginBottom: 24 }}>
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '10px 20px',
              fontSize: 13.5,
              fontWeight: 600,
              background: 'none',
              border: 'none',
              borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
              color: activeTab === tab ? '#2563eb' : '#6b7280',
              cursor: 'pointer',
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* ── Dashboard Tab ─────────────────────────────────────────────────── */}
      {activeTab === 'Dashboard' && (
        <DashboardTab data={kpis.data} loading={kpis.isLoading} error={kpis.error} currencySymbol={currencySymbol} />
      )}

      {/* ── Sales Tab ────────────────────────────────────────────────────── */}
      {activeTab === 'Sales' && (
        <SalesTab data={sales.data?.trends ?? []} loading={sales.isLoading} error={sales.error} currencySymbol={currencySymbol} />
      )}

      {/* ── Leads Tab ────────────────────────────────────────────────────── */}
      {activeTab === 'Leads' && (
        <LeadsTab data={leads.data?.sources ?? []} loading={leads.isLoading} error={leads.error} />
      )}

      {/* ── Finance Tab ──────────────────────────────────────────────────── */}
      {activeTab === 'Finance' && (
        <FinanceTab
          data={finance.data}
          loading={finance.isLoading}
          error={finance.error}
          currencySymbol={currencySymbol}
        />
      )}

      {/* ── Support Tab ──────────────────────────────────────────────────── */}
      {activeTab === 'Support' && (
        <SupportTab data={support.data?.metrics ?? []} loading={support.isLoading} error={support.error} />
      )}

      {/* ── Scheduled Tab ──────────────────────────────────────────────────── */}
      {activeTab === 'Scheduled' && (
        <ScheduledTab
          data={scheduledReports.data?.data ?? []}
          loading={scheduledReports.isLoading}
          error={scheduledReports.error}
          onOpenModal={() => setShowScheduleModal(true)}
          onDelete={handleDeleteScheduledReport}
          canWrite={canWrite}
        />
      )}

      {/* Schedule Modal */}
      {showScheduleModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: 'white',
            borderRadius: 12,
            width: '90%',
            maxWidth: 450,
            padding: 24,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', margin: 0 }}>
                Schedule Report
              </h3>
              <button
                className="crm-btn crm-btn-ghost"
                onClick={() => setShowScheduleModal(false)}
                style={{ padding: '6px 10px' }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
                  Report Name
                </label>
                <input
                  type="text"
                  value={scheduleName}
                  onChange={(e) => setScheduleName(e.target.value)}
                  placeholder="e.g. Weekly Sales Summary"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6, boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
                  Report Type
                </label>
                <select
                  value={scheduleReportType}
                  onChange={(e) => setScheduleReportType(e.target.value as any)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6 }}
                >
                  <option value="dashboard">Dashboard</option>
                  <option value="sales">Sales</option>
                  <option value="leads">Leads</option>
                  <option value="finance">Finance</option>
                  <option value="support">Support</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
                  Frequency
                </label>
                <select
                  value={scheduleFrequency}
                  onChange={(e) => setScheduleFrequency(e.target.value as any)}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6 }}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 6 }}>
                  Recipient Emails
                </label>
                <input
                  type="text"
                  value={scheduleEmails}
                  onChange={(e) => setScheduleEmails(e.target.value)}
                  placeholder="email1@example.com, email2@example.com"
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6, boxSizing: 'border-box' }}
                />
                <p style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>Separate multiple emails with commas</p>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
                <button
                  className="crm-btn crm-btn-secondary"
                  onClick={() => setShowScheduleModal(false)}
                  style={{ flex: 1 }}
                >
                  Cancel
                </button>
                <button
                  className="crm-btn crm-btn-primary"
                  onClick={handleCreateScheduledReport}
                  disabled={createScheduledReport.isPending}
                  style={{ flex: 1 }}
                >
                  {createScheduledReport.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Create Schedule'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DashboardTab({ data, loading, error, currencySymbol }: { data: any; loading: boolean; error: any; currencySymbol: string }) {
  if (loading) return <LoadingPane />;
  if (error || !data) return <ErrorPane />;
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
      <StatCard label="TOTAL LEADS" value={data.total_leads?.toLocaleString() ?? 0} />
      <StatCard label="TOTAL CUSTOMERS" value={data.total_customers?.toLocaleString() ?? 0} />
      <StatCard label="TOTAL COMPANIES" value={data.total_companies?.toLocaleString() ?? 0} />
      <StatCard label="OPEN DEALS" value={data.open_deals?.toLocaleString() ?? 0} />
      <StatCard label="TOTAL REVENUE" value={`${currencySymbol}${Number(data.total_revenue ?? 0).toLocaleString()}`} />
      <StatCard label="OPEN TICKETS" value={data.open_tickets?.toLocaleString() ?? 0} />
      <StatCard label="UPCOMING TASKS" value={data.upcoming_tasks?.toLocaleString() ?? 0} />
    </div>
  );
}

function SalesTab({ data, loading, error, currencySymbol }: { data: any[]; loading: boolean; error: any; currencySymbol: string }) {
  if (loading) return <LoadingPane />;
  if (error) return <ErrorPane />;
  const totalRevenue = data.reduce((s, r) => s + Number(r.revenue ?? 0), 0);
  const totalDeals = data.reduce((s, r) => s + Number(r.closed_deals ?? 0), 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <StatCard label="TOTAL SALES" value={`${currencySymbol}${totalRevenue.toLocaleString()}`} />
        <StatCard label="TOTAL CLOSED DEALS" value={totalDeals.toLocaleString()} />
      </div>
      <div className="crm-card">
        <div className="crm-card-header"><div className="crm-card-title">Revenue by Month</div></div>
        <div className="crm-card-body">
          {data.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>No sales data available</div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} tickFormatter={v => `${currencySymbol}${Number(v).toLocaleString()}`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} formatter={(v: any) => [`${currencySymbol}${Number(v).toLocaleString()}`, 'Revenue']} />
                <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      <div className="crm-card">
        <div className="crm-card-header"><div className="crm-card-title">Closed Deals by Month</div></div>
        <div className="crm-card-body">
          {data.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#9ca3af', padding: 40 }}>No data</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={data} barSize={32}>
                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#9ca3af' }} />
                <YAxis hide />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12 }} />
                <Bar dataKey="closed_deals" radius={[4, 4, 0, 0]}>
                  {data.map((_, i) => <Cell key={i} fill="#bfdbfe" />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function LeadsTab({ data, loading, error }: { data: any[]; loading: boolean; error: any }) {
  if (loading) return <LoadingPane />;
  if (error) return <ErrorPane />;
  const total = data.reduce((s, r) => s + Number(r.count ?? 0), 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <StatCard label="TOTAL LEADS" value={total.toLocaleString()} sub="Across all sources" />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="crm-card">
          <div className="crm-card-header"><div className="crm-card-title">Lead Sources</div></div>
          <div className="crm-card-body" style={{ display: 'flex', justifyContent: 'center' }}>
            {data.length === 0 ? (
              <div style={{ color: '#9ca3af', padding: 40, textAlign: 'center' }}>No lead source data</div>
            ) : (
              <PieChart width={220} height={220}>
                <Pie data={data} cx={110} cy={110} innerRadius={60} outerRadius={90} dataKey="count" nameKey="source" strokeWidth={0}>
                  {data.map((_, i) => <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: any, name: any) => [v, name]} />
              </PieChart>
            )}
          </div>
        </div>
        <div className="crm-card">
          <div className="crm-card-header"><div className="crm-card-title">Conversion Rates</div></div>
          <div className="crm-card-body">
            {data.length === 0 ? (
              <div style={{ color: '#9ca3af', textAlign: 'center', padding: 20 }}>No data</div>
            ) : data.map((s: any, i: number) => (
              <div key={s.source} style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, color: '#374151' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: SOURCE_COLORS[i % SOURCE_COLORS.length], display: 'inline-block' }} />
                    {s.source}
                  </span>
                  <span style={{ fontWeight: 600 }}>{s.count} leads · {Number(s.conversion_rate ?? 0).toFixed(1)}%</span>
                </div>
                <div style={{ height: 6, background: '#f3f4f6', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(s.conversion_rate ?? 0, 100)}%`, height: '100%', background: SOURCE_COLORS[i % SOURCE_COLORS.length], borderRadius: 4 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FinanceTab({ data, loading, error, currencySymbol }: {
  data: any; loading: boolean; error: any; currencySymbol: string;
}) {
  if (loading) return <LoadingPane />;
  if (error) return <ErrorPane />;
  const summary = data?.invoice_summary ?? [];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
        <StatCard label="TOTAL INVOICED"   value={`${currencySymbol}${Number(data?.total_invoiced ?? 0).toLocaleString()}`} />
        <StatCard label="TOTAL COLLECTED"  value={`${currencySymbol}${Number(data?.total_collected ?? 0).toLocaleString()}`} />
        <StatCard label="OUTSTANDING"      value={`${currencySymbol}${Number(data?.outstanding_balance ?? 0).toLocaleString()}`} />
        <StatCard label="OVERDUE INVOICES" value={data?.overdue_count ?? 0} sub={`${currencySymbol}${Number(data?.overdue_amount ?? 0).toLocaleString()} overdue`} subColor="#dc2626" />
      </div>
      <div className="crm-card">
        <div className="crm-card-header"><div className="crm-card-title">Invoice Breakdown by Status</div></div>
        <div className="crm-card-body">
          {summary.length === 0 ? (
            <div style={{ color: '#9ca3af', textAlign: 'center', padding: 40 }}>No invoice data</div>
          ) : (
            <table className="crm-table">
              <thead>
                <tr><th>STATUS</th><th>COUNT</th><th>TOTAL AMOUNT</th></tr>
              </thead>
              <tbody>
                {summary.map((s: any) => (
                  <tr key={s.status}>
                    <td>{s.status}</td>
                    <td>{s.count}</td>
                    <td style={{ fontWeight: 600 }}>{currencySymbol}{Number(s.total_amount ?? 0).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function SupportTab({ data, loading, error }: { data: any[]; loading: boolean; error: any }) {
  if (loading) return <LoadingPane />;
  if (error) return <ErrorPane />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {data.length === 0 ? (
        <div style={{ color: '#9ca3af', textAlign: 'center', padding: 60 }}>No support data available</div>
      ) : (
        <div className="crm-card">
          <div className="crm-card-header"><div className="crm-card-title">Tickets by Status</div></div>
          <div className="crm-card-body">
            <table className="crm-table">
              <thead>
                <tr><th>STATUS</th><th>COUNT</th><th>AVG RESOLUTION (min)</th></tr>
              </thead>
              <tbody>
                {data.map((m: any) => (
                  <tr key={m.status}>
                    <td>{m.status}</td>
                    <td style={{ fontWeight: 600 }}>{m.count}</td>
                    <td style={{ color: '#6b7280' }}>
                      {m.avg_resolution_time_minutes != null
                        ? `${Math.round(m.avg_resolution_time_minutes)} min`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
