import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Edit2, Trash2, Power, PowerOff, Loader2, Zap, CheckCircle2, Activity, Mail, Bell, ChevronRight, RefreshCw } from 'lucide-react';
import { useAutomations, useUpdateAutomation, useDeleteAutomation } from '@/hooks/useAutomations';
import { usePermission } from '@/hooks/usePermission';
import { TRIGGERS, LIVE_TRIGGERS } from '@/lib/automationConfig';
import { AutomationWizard } from '@/components/modules/AutomationWizard';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

const ACTION_BADGE: Record<string, { label: string; bg: string; color: string; icon: React.ReactNode }> = {
  send_email:    { label: 'Send Email',    bg: '#eff6ff', color: '#2563eb', icon: <Mail size={11} /> },
  notify_user:   { label: 'Notify User',   bg: '#fffbeb', color: '#d97706', icon: <Bell size={11} /> },
  notify_manager:{ label: 'Notify User',   bg: '#fffbeb', color: '#d97706', icon: <Bell size={11} /> },
};

function ActionBadges({ actions }: { actions: any[] }) {
  if (!actions?.length) return <span style={{ fontSize: 12, color: '#9ca3af' }}>No actions</span>;
  const unique = [...new Map(actions.map(a => [a.type, a])).values()];
  return (
    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
      {unique.map((a, i) => {
        const def = ACTION_BADGE[a.type] ?? { label: a.type, bg: '#f3f4f6', color: '#6b7280', icon: <Zap size={11} /> };
        return (
          <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 8, background: def.bg, color: def.color }}>
            {def.icon} {def.label}
          </span>
        );
      })}
    </div>
  );
}

export function AutomationsPage() {
  const canRead = usePermission('automations:read');
  const canWrite = usePermission('automations:write');
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [searchQuery, setSearchQuery] = useState('');
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [selectedAutomation, setSelectedAutomation] = useState<any>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const { data: automationsData, isLoading, error, refetch } = useAutomations({ skip: 0, limit: 100 });
  const updateAutomation = useUpdateAutomation();
  const deleteAutomation = useDeleteAutomation();

  const automations = automationsData?.data || [];
  const total = automationsData?.meta?.total || 0;
  const activeCount = automations.filter((a: any) => a.is_active).length;
  const inactiveCount = automations.filter((a: any) => !a.is_active).length;

  const filtered = (() => {
    let list = automations;
    if (statusFilter === 'active')   list = list.filter((a: any) => a.is_active);
    if (statusFilter === 'inactive') list = list.filter((a: any) => !a.is_active);
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter((a: any) => a.name.toLowerCase().includes(q) || a.trigger_event.toLowerCase().includes(q));
    }
    return list;
  })();

  const getTriggerLabel = (event: string) => TRIGGERS.find(t => t.value === event)?.label || event;
  const isLive = (event: string) => LIVE_TRIGGERS.has(event);

  const handleToggle = (automation: any, e: React.MouseEvent) => {
    e.stopPropagation();
    updateAutomation.mutate(
      { id: automation.id, data: { is_active: !automation.is_active }, version: automation.version },
      { onSuccess: () => toast.success(`Automation ${automation.is_active ? 'deactivated' : 'activated'}`) }
    );
  };

  const handleEdit = (automation: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditMode(true);
    setSelectedAutomation(automation);
    setIsWizardOpen(true);
  };

  const handleDelete = (automation: any, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteTarget({ id: automation.id, name: automation.name });
    setShowDeleteDialog(true);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteAutomation.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success('Automation deleted'); setShowDeleteDialog(false); setDeleteTarget(null); }
    });
  };

  if (isLoading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300, gap: 10, color: '#6b7280' }}>
      <Loader2 size={18} className="animate-spin" /> Loading automations…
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

  if (error) return (
    <div style={{ padding: 48, textAlign: 'center' }}>
      <div style={{ color: '#dc2626', marginBottom: 12 }}>Failed to load automations.</div>
      <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
    </div>
  );

  return (
    <div>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Automations</h1>
          <p className="crm-page-subtitle">Automate workflows triggered by CRM events.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => { setEditMode(false); setSelectedAutomation(null); setIsWizardOpen(true); }}>
            <Plus size={14} /> New Automation
          </button>
        )}
      </div>

      {/* ── Stat cards ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginTop: 24, marginBottom: 28 }}>
        {[
          { label: 'Total', value: total,         gradient: 'linear-gradient(135deg,#3b82f6,#2563eb)', shadow: 'rgba(59,130,246,0.3)',  icon: <Zap size={22} color="white" /> },
          { label: 'Active', value: activeCount,   gradient: 'linear-gradient(135deg,#10b981,#059669)', shadow: 'rgba(16,185,129,0.3)', icon: <CheckCircle2 size={22} color="white" /> },
          { label: 'Inactive', value: inactiveCount, gradient: 'linear-gradient(135deg,#f59e0b,#d97706)', shadow: 'rgba(245,158,11,0.3)', icon: <Activity size={22} color="white" /> },
        ].map(c => (
          <div key={c.label} style={{ padding: 24, borderRadius: 16, background: c.gradient, color: 'white', boxShadow: `0 4px 14px ${c.shadow}` }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 4 }}>{c.label} Automations</div>
                <div style={{ fontSize: 34, fontWeight: 700 }}>{c.value}</div>
              </div>
              <div style={{ width: 48, height: 48, borderRadius: 12, background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {c.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Filters ────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 380 }}>
          <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input className="crm-filter-input" style={{ width: '100%', paddingLeft: 36, height: 40, borderRadius: 10, border: '2px solid #e5e7eb' }}
            placeholder="Search automations…" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        {(['all', 'active', 'inactive'] as const).map(f => (
          <button key={f} onClick={() => setStatusFilter(f)} style={{
            padding: '8px 16px', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', border: '2px solid',
            borderColor: statusFilter === f ? (f === 'active' ? '#10b981' : f === 'inactive' ? '#f59e0b' : '#3b82f6') : '#e5e7eb',
            background: statusFilter === f ? (f === 'active' ? '#ecfdf5' : f === 'inactive' ? '#fef3c7' : '#eff6ff') : 'white',
            color: statusFilter === f ? (f === 'active' ? '#059669' : f === 'inactive' ? '#d97706' : '#2563eb') : '#6b7280',
          }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* ── List ───────────────────────────────────────────────────── */}
      {filtered.length === 0 ? (
        <div style={{ padding: '80px 20px', textAlign: 'center' }}>
          <div style={{ width: 72, height: 72, borderRadius: 18, background: 'linear-gradient(135deg,#3b82f6,#2563eb)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 8px 24px rgba(59,130,246,0.3)' }}>
            <Zap size={36} color="white" />
          </div>
          <h3 style={{ fontSize: 20, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
            {total === 0 ? 'No automations yet' : 'No results match your filter'}
          </h3>
          <p style={{ fontSize: 14, color: '#6b7280', marginBottom: 24 }}>
            {total === 0 ? 'Create your first automation to start saving time.' : 'Try a different search or filter.'}
          </p>
          {total === 0 && canWrite && (
            <button className="crm-btn crm-btn-primary" style={{ padding: '12px 24px', borderRadius: 10 }} onClick={() => { setEditMode(false); setSelectedAutomation(null); setIsWizardOpen(true); }}>
              Create First Automation
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.map((automation: any) => (
            <div
              key={automation.id}
              onClick={() => navigate(`/automations/${automation.id}`)}
              style={{ background: 'white', borderRadius: 12, border: '1.5px solid #e5e7eb', padding: '18px 20px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 16, transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.boxShadow = '0 4px 16px rgba(37,99,235,0.1)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'translateY(0)'; }}
            >
              {/* Icon */}
              <div style={{ width: 44, height: 44, borderRadius: 12, background: automation.is_active ? 'linear-gradient(135deg,#2563eb,#3b82f6)' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: automation.is_active ? '0 3px 10px rgba(37,99,235,0.3)' : 'none' }}>
                <Zap size={20} color={automation.is_active ? 'white' : '#9ca3af'} />
              </div>

              {/* Name + trigger */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: '#111827', fontSize: 15, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                  {automation.name}
                  {!isLive(automation.trigger_event) && (
                    <span style={{ fontSize: 10, color: '#d97706', background: '#fef3c7', padding: '2px 6px', borderRadius: 4, fontWeight: 700 }}>PENDING</span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Zap size={11} color="#9ca3af" /> {getTriggerLabel(automation.trigger_event)}
                  </span>
                  <span style={{ fontSize: 12, color: '#d1d5db' }}>·</span>
                  <ActionBadges actions={automation.actions} />
                </div>
              </div>

              {/* Created */}
              <div style={{ fontSize: 12, color: '#9ca3af', flexShrink: 0, textAlign: 'right', minWidth: 90 }}>
                {new Date(automation.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </div>

              {/* Toggle */}
              {canWrite && (
                <button
                  onClick={e => handleToggle(automation, e)}
                  disabled={updateAutomation.isPending}
                  title={automation.is_active ? 'Click to deactivate' : 'Click to activate'}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, border: 'none', background: automation.is_active ? '#d1fae5' : '#f3f4f6', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: automation.is_active ? '#065f46' : '#6b7280', flexShrink: 0, transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.06)'; }}
                  onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                >
                  {updateAutomation.isPending ? <Loader2 size={12} className="animate-spin" /> : automation.is_active ? <Power size={12} /> : <PowerOff size={12} />}
                  {automation.is_active ? 'Active' : 'Inactive'}
                </button>
              )}

              {/* Edit */}
              {canWrite && (
                <button onClick={e => handleEdit(automation, e)} className="crm-btn crm-btn-ghost" style={{ padding: '7px 12px', flexShrink: 0, gap: 5 }} title="Edit">
                  <Edit2 size={13} /> Edit
                </button>
              )}

              {/* Delete */}
              {canWrite && (
                <button onClick={e => handleDelete(automation, e)} style={{ padding: '7px 10px', background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', borderRadius: 8, flexShrink: 0, transition: 'background 0.2s' }} title="Delete"
                  onMouseEnter={e => { e.currentTarget.style.background = '#fef2f2'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'none'; }}>
                  <Trash2 size={14} />
                </button>
              )}

              {/* Detail arrow */}
              <ChevronRight size={16} color="#d1d5db" style={{ flexShrink: 0 }} />
            </div>
          ))}
        </div>
      )}

      <AutomationWizard isOpen={isWizardOpen} onClose={() => setIsWizardOpen(false)} mode={editMode ? 'edit' : 'create'} initialData={selectedAutomation} />
      <ConfirmDialog isOpen={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} onConfirm={confirmDelete} title="Delete Automation" description={`Delete "${deleteTarget?.name}"? This cannot be undone.`} />
    </div>
  );
}
