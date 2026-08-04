import { useState, useEffect } from 'react';
import { Plus, Search, AlertTriangle, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTickets } from '@/hooks/useTickets';
import { usePermission } from '@/hooks/usePermission';
import { TicketFormDrawer } from '@/components/modules/TicketFormDrawer';
import { useCustomerLabel } from '@/hooks/useEntityLabel';
import { useUsers } from '@/hooks/useUsers';
import type { TicketResponse } from '@/types/ticket';
import { ticketsApi } from '@/api/tickets';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';

const priorityBadge = (priority: string) => {
  const map: Record<string, { cls: string; icon?: string }> = {
    Urgent: { cls: 'crm-badge crm-badge-urgent', icon: '!' },
    High: { cls: 'crm-badge crm-badge-high', icon: '↑' },
    Medium: { cls: 'crm-badge crm-badge-medium', icon: '—' },
    Low: { cls: 'crm-badge crm-badge-low', icon: '↓' },
  };
  return map[priority] ?? { cls: 'crm-badge crm-badge-draft' };
};

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    Open: 'crm-badge crm-badge-open',
    'In Progress': 'crm-badge crm-badge-in-progress',
    'Pending Dev': 'crm-badge crm-badge-pending',
    Resolved: 'crm-badge crm-badge-resolved',
    Closed: 'crm-badge crm-badge-draft',
  };
  return map[status] ?? 'crm-badge crm-badge-draft';
};

function CustomerCell({ customerId }: { customerId?: string }) {
  const label = useCustomerLabel(customerId ?? undefined);
  if (!customerId) return <span style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: 13 }}>—</span>;
  return <span style={{ color: '#374151', fontWeight: 500, fontSize: 13 }}>{label || customerId}</span>;
}

function AssignedUserCell({ assignedTo, users }: { assignedTo?: string; users: any[] }) {
  if (!assignedTo) return <span style={{ color: '#9ca3af', fontStyle: 'italic', fontSize: 13 }}>Unassigned</span>;
  const user = users.find(u => u.id === assignedTo);
  if (!user) return <span style={{ color: '#9ca3af', fontSize: 13 }}>{assignedTo}</span>;
  const initials = `${user.first_name[0]}${user.last_name?.[0] || ''}`.toUpperCase();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
        {initials}
      </div>
      <span style={{ fontSize: 13 }}>{user.first_name} {user.last_name ?? ''}</span>
    </div>
  );
}

export function TicketsPage() {
  const canRead = usePermission('tickets:read');
  const canWrite = usePermission('tickets:write');
  const canDelete = usePermission('tickets:delete');
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [ticketToDelete, setTicketToDelete] = useState<TicketResponse | undefined>(undefined);
  const navigate = useNavigate();
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });
  const qc = useQueryClient();

  const users = usersData?.data ?? [];

  const deleteTicket = useMutation({
    mutationFn: (id: string) => ticketsApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tickets'] });
      toast.success('Ticket deleted successfully');
      setDeleteConfirmOpen(false);
      setTicketToDelete(undefined);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to delete ticket');
    },
  });

  useEffect(() => {
    setPage(1);
  }, [search, priorityFilter, statusFilter]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(priorityFilter ? { priority: priorityFilter } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
  };

  const { data: ticketsData, isLoading } = useTickets(queryParams);

  const tickets: TicketResponse[] = ticketsData?.data ?? [];
  const total = ticketsData?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  // Compute real stats from actual ticket data — no hardcoding
  const openCount     = tickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length;
  const breachedCount = tickets.filter(t => t.sla_breached).length;

  // Average resolution time from tickets that have resolution_time_minutes
  const resolvedWithTime = tickets.filter(t => t.resolution_time_minutes != null);
  const avgResolutionMins = resolvedWithTime.length > 0
    ? resolvedWithTime.reduce((sum, t) => sum + (t.resolution_time_minutes ?? 0), 0) / resolvedWithTime.length
    : null;
  const avgResolutionDisplay = avgResolutionMins != null
    ? avgResolutionMins < 60
      ? `${Math.round(avgResolutionMins)}m`
      : `${(avgResolutionMins / 60).toFixed(1)}h`
    : '—';

  const handleDeleteClick = (ticket: TicketResponse) => {
    setTicketToDelete(ticket);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = () => {
    if (ticketToDelete) {
      deleteTicket.mutate(ticketToDelete.id);
    }
  };

  // SLA compliance: non-breached / total with an SLA due date
  const withSla    = tickets.filter(t => t.sla_due_date != null);
  const slaPercent = withSla.length > 0
    ? Math.round(((withSla.length - breachedCount) / withSla.length) * 100)
    : null;

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Tickets. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Support Tickets</h1>
          <p className="crm-page-subtitle">Manage, prioritize, and resolve customer issues.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
            <Plus size={14} />
            Create Ticket
          </button>
        )}
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">OPEN TICKETS</div>
              <div className="crm-stat-value">{isLoading ? '—' : openCount}</div>
              <div style={{ fontSize: 12, color: breachedCount > 0 ? '#dc2626' : '#9ca3af', marginTop: 6 }}>
                {breachedCount > 0 ? `⚠ ${breachedCount} breached SLA` : 'All within SLA'}
              </div>
            </div>
            <div style={{ background: '#f3f4f6', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/></svg>
            </div>
          </div>
        </div>

        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">AVG. RESOLUTION TIME</div>
              <div className="crm-stat-value">{isLoading ? '—' : avgResolutionDisplay}</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>
                {resolvedWithTime.length > 0 ? `From ${resolvedWithTime.length} resolved ticket${resolvedWithTime.length !== 1 ? 's' : ''}` : 'No resolved tickets yet'}
              </div>
            </div>
            <div style={{ background: '#f3f4f6', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            </div>
          </div>
        </div>

        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">SLA COMPLIANCE</div>
              <div className="crm-stat-value" style={{ color: slaPercent != null && slaPercent < 90 ? '#dc2626' : '#16a34a' }}>
                {isLoading ? '—' : slaPercent != null ? `${slaPercent}%` : '—'}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 6 }}>
                {withSla.length > 0 ? `${withSla.length} tickets with SLA` : 'No SLA-tracked tickets'}
              </div>
            </div>
            <div style={{ background: '#f3f4f6', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
          </div>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="crm-filter-row" style={{ marginBottom: 0 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 400 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            style={{ width: '100%', minWidth: 0 }}
            placeholder="Search tickets, customers, or subjects..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="crm-filter-select"
          value={priorityFilter}
          onChange={e => setPriorityFilter(e.target.value)}
        >
          <option value="">All Priorities</option>
          <option value="Low">Low</option>
          <option value="Medium">Medium</option>
          <option value="High">High</option>
          <option value="Urgent">Urgent</option>
        </select>
        <select
          className="crm-filter-select"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>
      </div>

      {/* Table */}
      <div className="crm-table-wrap" style={{ marginTop: 16 }}>
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>Loading tickets...</div>
        ) : (
          <>
            <table className="crm-table">
              <thead>
                <tr>
                  <th>TICKET #</th>
                  <th>SUBJECT</th>
                  <th>CUSTOMER</th>
                  <th>PRIORITY</th>
                  <th>STATUS</th>
                  <th>ASSIGNED TO</th>
                  <th>SLA</th>
                  {canDelete && <th style={{ width: 60 }}>ACTIONS</th>}
                </tr>
              </thead>
              <tbody>
                {tickets.length === 0 ? (
                  <tr>
                    <td colSpan={canDelete ? 8 : 7} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                      No tickets found.
                    </td>
                  </tr>
                ) : tickets.map((ticket) => {
                  const pri = priorityBadge(ticket.priority);
                  return (
                    <tr key={ticket.id} onClick={() => navigate(`/tickets/${ticket.id}`)}>
                      <td>
                        <span style={{ color: '#2563eb', fontWeight: 600, fontSize: 13 }}>
                          #{ticket.ticket_number}
                        </span>
                        <div style={{ fontSize: 11, color: '#9ca3af' }}>
                          Reported {ticket.created_at ? new Date(ticket.created_at).toLocaleDateString() : '—'}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {ticket.sla_breached && <AlertTriangle size={14} color="#dc2626" />}
                          <span style={{ fontWeight: 500, color: '#111827' }}>{ticket.subject}</span>
                        </div>
                      </td>
                      <td><CustomerCell customerId={ticket.customer_id ?? undefined} /></td>
                      <td>
                        <span className={pri.cls}>
                          {pri.icon && <span>{pri.icon} </span>}
                          {ticket.priority}
                        </span>
                      </td>
                      <td>
                        <span className={statusBadge(ticket.status)}>{ticket.status}</span>
                      </td>
                      <td>
                        <AssignedUserCell assignedTo={ticket.assigned_to ?? undefined} users={users} />
                      </td>
                      <td>
                        {ticket.sla_breached ? (
                          <span className="crm-sla-breached">● Breached</span>
                        ) : ticket.sla_due_date ? (
                          <span className="crm-sla-ok">● On Track</span>
                        ) : (
                          <span style={{ color: '#9ca3af' }}>—</span>
                        )}
                      </td>
                      {canDelete && (
                        <td>
                          <button
                            className="crm-btn crm-btn-ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteClick(ticket);
                            }}
                            style={{ padding: '4px 8px', color: '#dc2626' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="crm-pagination">
              <span>Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} entries</span>
              <div className="crm-pagination-btns">
                <button className="crm-pagination-btn" onClick={() => page > 1 && setPage(page - 1)} disabled={page === 1}>Prev</button>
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
                <button className="crm-pagination-btn" onClick={() => page < totalPages && setPage(page + 1)} disabled={page >= totalPages}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      <TicketFormDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />

      <ConfirmDialog
        isOpen={deleteConfirmOpen}
        onClose={() => {
          setDeleteConfirmOpen(false);
          setTicketToDelete(undefined);
        }}
        onConfirm={handleConfirmDelete}
        title="Delete Ticket"
        description={`Are you sure you want to delete ticket #${ticketToDelete?.ticket_number}? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="error"
      />
    </div>
  );
}
