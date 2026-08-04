import { useState } from 'react';
import { Phone, Mail, Handshake, FileText, CheckCircle, RefreshCw, Plus, Calendar, User, Search, Loader2, AlertCircle, Settings } from 'lucide-react';
import { useActivities, useCreateActivity } from '@/hooks/useActivities';
import { useLeads } from '@/hooks/useLeads';
import { useCustomers } from '@/hooks/useCustomers';
import { useDeals } from '@/hooks/useDeals';
import { useTickets } from '@/hooks/useTickets';
import { usePermission } from '@/hooks/usePermission';
import type { ActivityResponse } from '@/types/activity';
import { toast } from 'sonner';
import { useUsers } from '@/hooks/useUsers';
import { EntitySelect } from '@/components/ui/EntitySelect';

const ACTIVITY_ICONS: Record<string, any> = {
  Call: Phone,
  Email: Mail,
  Meeting: Handshake,
  Note: FileText,
  StatusChange: RefreshCw,
  TaskCreated: CheckCircle,
  System: Settings,
};

const ACTIVITY_COLORS: Record<string, { bg: string; color: string }> = {
  Call: { bg: '#dbeafe', color: '#1e40af' },
  Email: { bg: '#e0e7ff', color: '#4338ca' },
  Meeting: { bg: '#dcfce7', color: '#166534' },
  Note: { bg: '#fef3c7', color: '#92400e' },
  StatusChange: { bg: '#fce7f3', color: '#9d174d' },
  TaskCreated: { bg: '#d1fae5', color: '#065f46' },
  System: { bg: '#f3f4f6', color: '#4b5563' },
};

export function ActivitiesPage() {
  const canRead = usePermission('activities:read');
  const canWrite = usePermission('activities:write');
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [typeFilter, setTypeFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [newActivityType, setNewActivityType] = useState('Note');
  const [newRelatedType, setNewRelatedType] = useState('Lead');
  const [newRelatedId, setNewRelatedId] = useState('');
  const [newDescription, setNewDescription] = useState('');

  const queryParams: Record<string, unknown> = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(typeFilter ? { type: typeFilter } : {}),
    ...(entityFilter ? { related_to_type: entityFilter } : {}),
  };

  const { data: activitiesData, isLoading, error, refetch } = useActivities(queryParams);
  const createActivity = useCreateActivity();
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });

  // Load entities for Related To selector (simple, up to 200 each)
  const { data: leadsData } = useLeads({ skip: 0, limit: 200 });
  const { data: customersData } = useCustomers({ skip: 0, limit: 200 });
  const { data: dealsData } = useDeals({ skip: 0, limit: 200 });
  const { data: ticketsData } = useTickets({ skip: 0, limit: 200 });

  const activities = activitiesData?.data ?? [];
  const users = usersData?.data ?? [];
  const total = activitiesData?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const handleCreateActivity = () => {
    if (!newDescription.trim()) {
      return toast.error('Description is required');
    }
    if (!newRelatedId.trim()) {
      return toast.error('Related record ID is required');
    }
    createActivity.mutate({
      type: newActivityType as any,
      description: newDescription.trim(),
      related_to_type: newRelatedType as any,
      related_to_id: newRelatedId.trim(),
    });
    setNewDescription('');
    setNewRelatedId('');
    setIsDrawerOpen(false);
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
        <Loader2 size={18} className="animate-spin" /> Loading activities...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <AlertCircle size={32} color="#dc2626" style={{ marginBottom: 8 }} />
        <div>Failed to load activities</div>
        <button className="crm-btn crm-btn-ghost" style={{ marginTop: 12 }} onClick={() => refetch()}>
          <RefreshCw size={14} /> Retry
        </button>
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Activities. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Activity Timeline</h1>
          <p className="crm-page-subtitle">Track all activities across your CRM records.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
            <Plus size={14} />
            Log Activity
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="crm-filter-row">
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            placeholder="Search activities..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="crm-filter-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          <option value="Call">Call</option>
          <option value="Email">Email</option>
          <option value="Meeting">Meeting</option>
          <option value="Note">Note</option>
          <option value="StatusChange">StatusChange</option>
          <option value="System">System</option>
        </select>
        <select className="crm-filter-select" value={entityFilter} onChange={e => setEntityFilter(e.target.value)}>
          <option value="">All Entities</option>
          <option value="Lead">Lead</option>
          <option value="Customer">Customer</option>
          <option value="Deal">Deal</option>
          <option value="Ticket">Ticket</option>
          <option value="Company">Company</option>
        </select>
        <button className="crm-btn crm-btn-ghost">
          <Calendar size={13} />
          Date Range
        </button>
      </div>

      {/* Timeline */}
      <div className="crm-table-wrap" style={{ padding: '24px 0' }}>
        {activities.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
            <FileText size={48} color="#d1d5db" style={{ margin: '0 auto 16px', display: 'block' }} />
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>No activities yet</div>
            <div style={{ fontSize: 13 }}>Start logging activities to build your timeline.</div>
          </div>
        ) : (
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            {activities.map((activity, index) => {
              const Icon = ACTIVITY_ICONS[(activity as any).type] || FileText;
              const colors = ACTIVITY_COLORS[(activity as any).type] || { bg: '#f3f4f6', color: '#4b5563' };
              const isLast = index === activities.length - 1;
              const performer = users.find((u: any) => u.id === (activity as any).performed_by);
              const performerName = performer ? [performer.first_name, performer.last_name].filter(Boolean).join(' ').trim() || performer.email : undefined;

              return (
                <div key={activity.id} style={{ display: 'flex', gap: 16, paddingBottom: isLast ? 0 : 24 }}>
                  {/* Timeline line */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 40 }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: colors.bg, color: colors.color,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0,
                    }}>
                      <Icon size={16} />
                    </div>
                    {!isLast && (
                      <div style={{ width: 2, flex: 1, background: '#e5e7eb', marginTop: 8, minHeight: 40 }} />
                    )}
                  </div>

                  {/* Activity content */}
                  <div style={{ flex: 1, paddingTop: 4 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{
                        fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4,
                        background: colors.bg, color: colors.color, textTransform: 'uppercase',
                      }}>
                        {(activity as any).type}
                      </span>
                      <span style={{ fontSize: 12, color: '#9ca3af' }}>{formatTime(activity.created_at)}</span>
                    </div>
                    <div style={{ fontSize: 14, color: '#111827', lineHeight: 1.5, marginBottom: 8 }}>
                      {activity.description}
                    </div>
                    {(activity.related_to_type || performerName) && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, color: '#6b7280' }}>
                        {performerName && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <User size={12} />
                            {performerName}
                          </div>
                        )}
                        {activity.related_to_type && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <FileText size={12} />
                            {activity.related_to_type} ({activity.related_to_id?.slice(0, 8)}...)
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {activities.length > 0 && (
          <div className="crm-pagination" style={{ marginTop: 24 }}>
            <span>Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} entries</span>
            <div className="crm-pagination-btns">
              <button className="crm-pagination-btn" onClick={() => page > 1 && setPage(page - 1)} disabled={page === 1}>‹</button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    className={`crm-pagination-btn ${pageNum === page ? 'active' : ''}`}
                    onClick={() => setPage(pageNum)}
                  >
                    {pageNum}
                  </button>
                );
              })}
              {totalPages > 5 && <span style={{ padding: '0 4px' }}>...</span>}
              <button className="crm-pagination-btn" onClick={() => page < totalPages && setPage(page + 1)} disabled={page >= totalPages}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Log Activity Drawer */}
      {isDrawerOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end',
        }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={() => setIsDrawerOpen(false)} />
          <div style={{
            position: 'relative', width: 400, background: 'white',
            borderTopLeftRadius: 12, borderTopRightRadius: 12,
            boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.15)',
            maxHeight: '80vh', display: 'flex', flexDirection: 'column',
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Log Activity</h2>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={() => setIsDrawerOpen(false)}>
                ✕
              </button>
            </div>
            <div style={{ padding: 20, flex: 1, overflow: 'auto' }}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Activity Type</label>
                <select
                  className="crm-filter-select"
                  style={{ width: '100%' }}
                  value={newActivityType}
                  onChange={e => setNewActivityType(e.target.value)}
                >
                  <option value="Note">Note</option>
                  <option value="Call">Call</option>
                  <option value="Email">Email</option>
                  <option value="Meeting">Meeting</option>
                  <option value="StatusChange">StatusChange</option>
                  <option value="System">System</option>
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Related To Type</label>
                <select
                  className="crm-filter-select"
                  style={{ width: '100%' }}
                  value={newRelatedType}
                  onChange={(e) => setNewRelatedType(e.target.value)}
                >
                  <option value="Lead">Lead</option>
                  <option value="Customer">Customer</option>
                  <option value="Deal">Deal</option>
                  <option value="Ticket">Ticket</option>
                  <option value="Company">Company</option>
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Related To</label>
                {/* Use EntitySelect with options depending on related type */}
                <div>
                  {newRelatedType === 'Lead' && (
                    <EntitySelect
                      value={newRelatedId}
                      onChange={(v) => setNewRelatedId(v)}
                      options={(leadsData?.data ?? []).map((l: any) => ({ id: l.id, label: l.title || `${l.first_name ?? ''} ${l.last_name ?? ''}`.trim() || l.id }))}
                      placeholder="Select a lead..."
                    />
                  )}
                  {newRelatedType === 'Customer' && (
                    <EntitySelect
                      value={newRelatedId}
                      onChange={(v) => setNewRelatedId(v)}
                      options={(customersData?.data ?? []).map((c: any) => ({ id: c.id, label: `${c.first_name ?? ''} ${c.last_name ?? ''}`.trim() || c.email || c.id }))}
                      placeholder="Select a customer..."
                    />
                  )}
                  {newRelatedType === 'Deal' && (
                    <EntitySelect
                      value={newRelatedId}
                      onChange={(v) => setNewRelatedId(v)}
                      options={(dealsData?.data ?? []).map((d: any) => ({ id: d.id, label: d.name || d.id }))}
                      placeholder="Select a deal..."
                    />
                  )}
                  {newRelatedType === 'Ticket' && (
                    <EntitySelect
                      value={newRelatedId}
                      onChange={(v) => setNewRelatedId(v)}
                      options={(ticketsData?.data ?? []).map((t: any) => ({ id: t.id, label: t.subject || t.id }))}
                      placeholder="Select a ticket..."
                    />
                  )}
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Description</label>
                <textarea
                  style={{ width: '100%', minHeight: 120, border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, resize: 'vertical' }}
                  placeholder="Describe the activity..."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                />
              </div>
            </div>
            <div style={{ padding: '16px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button className="crm-btn crm-btn-ghost" onClick={() => setIsDrawerOpen(false)}>Cancel</button>
              <button className="crm-btn crm-btn-primary" onClick={handleCreateActivity} disabled={createActivity.isPending}>
                {createActivity.isPending ? 'Saving...' : 'Log Activity'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
