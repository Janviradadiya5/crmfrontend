import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Power, PowerOff, Loader2, ChevronDown, ChevronUp, Zap, Activity, Clock, CheckCircle2, XCircle, AlertTriangle, Edit2, Mail, Bell, RefreshCw } from 'lucide-react';
import { useAutomation, useUpdateAutomation, useAutomationHistory } from '@/hooks/useAutomations';
import { usePermission } from '@/hooks/usePermission';
import { useEmailTemplates } from '@/hooks/useEmails';
import { TRIGGERS, LIVE_TRIGGERS, AUTOMATION_STATUSES } from '@/lib/automationConfig';
import { AutomationWizard } from '@/components/modules/AutomationWizard';
import { toast } from 'sonner';

// ── helpers ────────────────────────────────────────────────────────────────

function fmtDate(s: string) {
  return new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtMs(ms: number) {
  return ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`;
}

const ACTION_ICONS: Record<string, React.ReactNode> = {
  send_email:     <Mail size={14} color="#2563eb" />,
  notify_user:    <Bell size={14} color="#d97706" />,
  notify_manager: <Bell size={14} color="#d97706" />,
};
const ACTION_LABELS: Record<string, string> = {
  send_email:     'Send Email',
  notify_user:    'Notify User',
  notify_manager: 'Notify User',
};

function ActionCard({ action, templates }: { action: any; templates: any[] }) {
  const icon  = ACTION_ICONS[action.type]  ?? <Zap size={14} color="#6b7280" />;
  const label = ACTION_LABELS[action.type] ?? action.type;
  const template = templates.find((t: any) => t.id === action.template_id);

  return (
    <div style={{ padding: '14px 16px', background: 'white', borderRadius: 10, border: '1.5px solid #e5e7eb', display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <div style={{ width: 32, height: 32, borderRadius: 8, background: action.type === 'send_email' ? '#eff6ff' : '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', marginBottom: 4 }}>{label}</div>
        {action.type === 'send_email' && (
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            {action.template_id ? <span>Template: <code style={{ background: '#f3f4f6', padding: '1px 5px', borderRadius: 4 }}>{template?.name || action.template_id}</code></span> : 'No template selected'}
            {action.to_field && <span style={{ marginLeft: 8 }}>→ <em>{action.to_field}</em></span>}
          </div>
        )}
        {(action.type === 'notify_user' || action.type === 'notify_manager') && (
          <div style={{ fontSize: 12, color: '#6b7280' }}>
            {action.message || 'No message set'}
            {action.action_url && <span style={{ marginLeft: 8, color: '#2563eb' }}>{action.action_url}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── page ───────────────────────────────────────────────────────────────────

export function AutomationDetailPage() {
  const canRead = usePermission('automations:read');
  const canWrite = usePermission('automations:write');
  const { id }   = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [activeTab,     setActiveTab]     = useState<'overview' | 'history'>('overview');
  const [isWizardOpen,  setIsWizardOpen]  = useState(false);
  const [expandedRows,  setExpandedRows]  = useState<Set<string>>(new Set());

  const { data: automation, isLoading, error } = useAutomation(id || '');
  const updateAutomation = useUpdateAutomation();
  const { data: historyData, isLoading: historyLoading, refetch: refetchHistory } = useAutomationHistory({ rule_id: id, skip: 0, limit: 50 });
  const { data: templatesData } = useEmailTemplates();
  const templates = templatesData?.data ?? [];

  const history      = historyData?.data || [];
  const failedCount  = history.filter((h: any) => h.status === 'failed').length;
  const successCount = history.filter((h: any) => h.status === 'success').length;

  const triggerLabel = (e: string) => TRIGGERS.find(t => t.value === e)?.label || e;
  const live         = (e: string) => LIVE_TRIGGERS.has(e);

  const handleToggle = () => {
    if (!automation) return;
    updateAutomation.mutate(
      { id: id || '', data: { is_active: !automation.is_active }, version: automation.version },
      { onSuccess: () => toast.success(`Automation ${automation.is_active ? 'deactivated' : 'activated'}`) }
    );
  };

  const toggleRow = (rowId: string) => {
    const s = new Set(expandedRows);
    s.has(rowId) ? s.delete(rowId) : s.add(rowId);
    setExpandedRows(s);
  };

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
      <Loader2 size={18} className="animate-spin" /> Loading automation…
    </div>
  );
  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Automations. Please contact your administrator.
        </p>
      </div>
    );
  }
  if (error || !automation) return (
    <div style={{ padding: 48, textAlign: 'center', color: '#dc2626' }}>Failed to load automation.</div>
  );

  const conditions: any[] = automation.conditions && typeof automation.conditions === 'object'
    ? Object.entries(automation.conditions).map(([field, value]) => ({ field, operator: 'equals', value: String(value) }))
    : [];

  return (
    <div>
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button onClick={() => navigate('/automations')} className="crm-btn crm-btn-ghost" style={{ padding: '8px 10px', borderRadius: 8 }}>
            <ArrowLeft size={18} />
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: automation.is_active ? 'linear-gradient(135deg,#2563eb,#3b82f6)' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: automation.is_active ? '0 4px 12px rgba(37,99,235,0.3)' : 'none' }}>
              <Zap size={20} color={automation.is_active ? 'white' : '#9ca3af'} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 700, color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                {automation.name}
                {!live(automation.trigger_event) && (
                  <span style={{ fontSize: 11, color: '#d97706', background: '#fef3c7', padding: '2px 7px', borderRadius: 6, fontWeight: 700 }}>PENDING</span>
                )}
              </h1>
              <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6b7280' }}>Trigger: {triggerLabel(automation.trigger_event)}</p>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={handleToggle}
            disabled={updateAutomation.isPending}
            style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '10px 18px', borderRadius: 10, border: 'none', background: automation.is_active ? '#d1fae5' : '#f3f4f6', cursor: 'pointer', fontSize: 13, fontWeight: 700, color: automation.is_active ? '#065f46' : '#6b7280', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.04)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
          >
            {updateAutomation.isPending ? <Loader2 size={13} className="animate-spin" /> : automation.is_active ? <Power size={13} /> : <PowerOff size={13} />}
            {automation.is_active ? 'Active' : 'Inactive'}
          </button>
          <button className="crm-btn crm-btn-primary" onClick={() => setIsWizardOpen(true)} style={{ gap: 6 }}>
            <Edit2 size={13} /> Edit
          </button>
        </div>
      </div>

      {/* ── Pending banner ─────────────────────────────────────────── */}
      {!live(automation.trigger_event) && (
        <div style={{ marginBottom: 24, padding: '14px 18px', background: 'linear-gradient(135deg,#fef3c7,#fde68a)', border: '2px solid #fcd34d', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: 'rgba(217,119,6,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Clock size={18} color="#d97706" />
          </div>
          <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>
            This trigger is pending backend support — the automation will start firing once the trigger is enabled.
          </span>
        </div>
      )}

      {/* ── Stat cards ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        {[
          { label: 'Total Runs',    value: history.length,                   icon: <Activity size={16} color="#2563eb" />,    bg: '#eff6ff' },
          { label: 'Successful',   value: successCount,                      icon: <CheckCircle2 size={16} color="#059669" />, bg: '#ecfdf5' },
          { label: 'Failed',       value: failedCount,                       icon: <AlertTriangle size={16} color="#dc2626" />,bg: '#fef2f2' },
          { label: 'Actions',      value: automation.actions?.length || 0,   icon: <Zap size={16} color="#7c3aed" />,          bg: '#f5f3ff' },
        ].map(c => (
          <div key={c.label} style={{ background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', padding: '16px 18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{c.label}</span>
              <div style={{ width: 28, height: 28, borderRadius: 7, background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{c.icon}</div>
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ───────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', borderBottom: '2px solid #e5e7eb', marginBottom: 24 }}>
        {[
          { key: 'overview' as const, label: 'Overview',          icon: <Zap size={13} /> },
          { key: 'history'  as const, label: 'Execution History', icon: <Activity size={13} /> },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '10px 22px', fontSize: 13, fontWeight: 600, cursor: 'pointer',
            color: activeTab === tab.key ? '#2563eb' : '#6b7280',
            borderBottom: activeTab === tab.key ? '2px solid #2563eb' : '2px solid transparent',
            marginBottom: -2, background: 'none', border: 'none',
          }}>{tab.icon} {tab.label}</button>
        ))}
      </div>

      {/* ── Overview tab ───────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

          {/* Trigger */}
          <div style={{ background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={14} color="#2563eb" />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Trigger</span>
            </div>
            <div style={{ padding: '16px 18px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#eff6ff', color: '#2563eb', padding: '8px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
                <Zap size={14} /> {triggerLabel(automation.trigger_event)}
              </div>
              <div style={{ marginTop: 10, fontSize: 12, color: '#6b7280' }}>
                When this event fires, all configured actions run.
              </div>
            </div>
          </div>

          {/* Conditions */}
          <div style={{ background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Activity size={14} color="#7c3aed" />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Conditions</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9ca3af' }}>{conditions.length} rule{conditions.length !== 1 ? 's' : ''}</span>
            </div>
            <div style={{ padding: '16px 18px' }}>
              {conditions.length === 0 ? (
                <div style={{ fontSize: 13, color: '#9ca3af', fontStyle: 'italic' }}>No conditions — runs on every trigger</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {conditions.map((c, i) => (
                    <div key={i} style={{ fontSize: 13, color: '#374151', background: '#f9fafb', padding: '7px 12px', borderRadius: 8, display: 'flex', gap: 6 }}>
                      <code style={{ color: '#7c3aed' }}>{c.field}</code>
                      <span style={{ color: '#9ca3af' }}>{c.operator}</span>
                      <code style={{ color: '#059669' }}>{c.value}</code>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Zap size={14} color="#059669" />
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Actions</span>
              <span style={{ marginLeft: 'auto', fontSize: 11, color: '#9ca3af' }}>{automation.actions?.length || 0} configured</span>
            </div>
            <div style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {(automation.actions || []).length === 0 ? (
                <div style={{ fontSize: 13, color: '#9ca3af', fontStyle: 'italic' }}>No actions configured.</div>
              ) : (
                (automation.actions || []).map((a: any, i: number) => (
                  <ActionCard key={i} action={a} templates={templates} />
                ))
              )}
            </div>
          </div>

          {/* Meta */}
          <div style={{ gridColumn: '1 / -1', background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid #f3f4f6' }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>Details</span>
            </div>
            <div style={{ padding: '16px 18px', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16 }}>
              {[
                { label: 'Status',       value: automation.is_active ? 'Active' : 'Inactive' },
                { label: 'Version',      value: `v${automation.version}` },
                { label: 'Created',      value: fmtDate(automation.created_at) },
                { label: 'Last Updated', value: fmtDate(automation.updated_at) },
              ].map(row => (
                <div key={row.label}>
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 3 }}>{row.label}</div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{row.value}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── History tab ────────────────────────────────────────────── */}
      {activeTab === 'history' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
            <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, gap: 5 }} onClick={() => refetchHistory()}>
              <RefreshCw size={12} /> Refresh
            </button>
          </div>
          <div style={{ background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', overflow: 'hidden' }}>
            {historyLoading ? (
              <div style={{ padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
                <Loader2 size={18} className="animate-spin" /> Loading history…
              </div>
            ) : history.length === 0 ? (
              <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
                <div style={{ width: 60, height: 60, borderRadius: 14, background: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                  <Activity size={28} color="#9ca3af" />
                </div>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 6 }}>No execution history</div>
                <div style={{ fontSize: 13 }}>This automation hasn't run yet.</div>
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead style={{ background: '#f9fafb' }}>
                  <tr>
                    {['Date / Time', 'Status', 'Duration', 'Trigger Payload', ''].map((h, i) => (
                      <th key={h} style={{ padding: '10px 16px', fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: i === 0 ? 'left' : i < 3 ? 'left' : 'right', borderBottom: '1px solid #e5e7eb' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {history.map((h: any) => {
                    const si = AUTOMATION_STATUSES[h.status as keyof typeof AUTOMATION_STATUSES] || { label: h.status, color: '#6b7280' };
                    const isExp = expandedRows.has(h.id);
                    return (
                      <>
                        <tr key={h.id} style={{ borderBottom: '1px solid #f3f4f6' }}
                          onMouseEnter={e => { e.currentTarget.style.background = '#f9fafb'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'white'; }}>
                          <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151', fontWeight: 500 }}>{fmtDate(h.created_at)}</td>
                          <td style={{ padding: '12px 16px' }}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 10, background: si.color + '20', color: si.color }}>
                              {si.label}
                            </span>
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: 13, color: '#374151' }}>
                            {h.execution_time_ms ? fmtMs(h.execution_time_ms) : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', fontSize: 12, color: '#9ca3af', fontFamily: 'monospace', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {h.trigger_payload ? JSON.stringify(h.trigger_payload).slice(0, 60) + '…' : '—'}
                          </td>
                          <td style={{ padding: '12px 16px', textAlign: 'right' }}>
                            <button onClick={() => toggleRow(h.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 6, borderRadius: 6 }}>
                              {isExp ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                            </button>
                          </td>
                        </tr>
                        {isExp && (
                          <tr key={`${h.id}-exp`}>
                            <td colSpan={5} style={{ padding: 0, borderBottom: '1px solid #e5e7eb' }}>
                              <div style={{ padding: 20, background: '#f8fafc' }}>
                                {h.logs?.length > 0 && (
                                  <div style={{ marginBottom: 14 }}>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Execution Log</div>
                                    <ul style={{ margin: 0, padding: '0 0 0 16px', color: '#6b7280', fontSize: 12, lineHeight: 1.8 }}>
                                      {h.logs.map((log: any, i: number) => (
                                        <li key={i}>{typeof log === 'object' ? JSON.stringify(log) : log}</li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                                {h.trigger_payload && (
                                  <div>
                                    <div style={{ fontSize: 11, fontWeight: 700, color: '#374151', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trigger Payload</div>
                                    <pre style={{ margin: 0, padding: 14, background: '#1e293b', color: '#e2e8f0', borderRadius: 10, fontSize: 12, overflow: 'auto' }}>
                                      {JSON.stringify(h.trigger_payload, null, 2)}
                                    </pre>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      <AutomationWizard isOpen={isWizardOpen} onClose={() => setIsWizardOpen(false)} mode="edit" initialData={automation} />
    </div>
  );
}
