import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, MoreVertical, UserPlus, Ban, Check, Send, MessageSquare, Plus, Trash2, X, AlertTriangle } from 'lucide-react';
import { useState } from 'react';
import { useTicket, useUpdateTicket, useAddTicketReply } from '@/hooks/useTickets';
import { useCannedResponses, useCreateCannedResponse, useDeleteCannedResponse } from '@/hooks/useCannedResponses';
import { useUsers } from '@/hooks/useUsers';
import { useCustomer } from '@/hooks/useCustomers';
import { useCustomerLabel } from '@/hooks/useEntityLabel';
import { usePermission } from '@/hooks/usePermission';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';

export function TicketDetailPage() {
  const canRead = usePermission('tickets:read');
  const canWrite = usePermission('tickets:write');
  const canDelete = usePermission('tickets:delete');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: ticketData, isLoading, error } = useTicket(id || '');
  const updateTicket = useUpdateTicket(id || '');
  const addReply = useAddTicketReply(id || '');
  const { data: cannedResponsesData } = useCannedResponses();
  const createCannedResponse = useCreateCannedResponse();
  const deleteCannedResponse = useDeleteCannedResponse();
  const { data: usersData } = useUsers({ skip: 0, limit: 200 });
  const { data: customerData } = useCustomer(ticketData?.customer_id ?? '');
  const customerLabel = useCustomerLabel(ticketData?.customer_id ?? undefined);

  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);
  const [showCannedResponses, setShowCannedResponses] = useState(false);
  const [showCreateCanned, setShowCreateCanned] = useState(false);
  const [newCannedTitle, setNewCannedTitle] = useState('');
  const [newCannedContent, setNewCannedContent] = useState('');
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  const cannedResponses = cannedResponsesData?.data ?? [];
  const users = usersData?.data ?? [];
  const ticket = ticketData;

  if (isLoading) return <div>Loading...</div>;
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
  if (error) return <div>Error loading ticket</div>;

  const handleAssign = () => {
    setIsAssignOpen(true);
  };

  const handleAssignSubmit = (userId: string) => {
    if (!ticket?.version) {
      toast.error('Ticket version not available');
      return;
    }
    updateTicket.mutate(
      { data: { assigned_to: userId }, version: ticket.version },
      { onSuccess: () => { toast.success('Ticket assigned'); setIsAssignOpen(false); } }
    );
  };

  const handleClose = () => {
    if (!ticket?.version) {
      toast.error('Ticket version not available');
      return;
    }
    setShowCloseConfirm(true);
  };

  const confirmClose = () => {
    if (!ticket?.version) {
      toast.error('Ticket version not available');
      return;
    }
    updateTicket.mutate({ data: { status: 'Closed' }, version: ticket.version });
    setShowCloseConfirm(false);
  };

  const handleResolve = () => {
    if (!ticket?.version) {
      toast.error('Ticket version not available');
      return;
    }
    updateTicket.mutate({ data: { status: 'Resolved' }, version: ticket.version });
  };

  const handleSendReply = () => {
    if (!replyText.trim()) {
      toast.error('Please enter a reply');
      return;
    }
    addReply.mutate({ reply_text: replyText, is_internal_note: isInternalNote });
    setReplyText('');
  };

  const handleInsertCannedResponse = (content: string) => {
    setReplyText(prev => prev + (prev ? '\n\n' : '') + content);
    setShowCannedResponses(false);
  };

  const handleCreateCannedResponse = () => {
    if (!newCannedTitle.trim() || !newCannedContent.trim()) {
      toast.error('Title and content are required');
      return;
    }
    createCannedResponse.mutate({
      name: newCannedTitle,
      category: 'General',
      subject: '',
      body: newCannedContent,
    });
    setNewCannedTitle('');
    setNewCannedContent('');
    setShowCreateCanned(false);
  };

  const assignedUser = users.find(u => u.id === ticket?.assigned_to);

  const getStatusColor = (status: string) => {
    const colors: Record<string, { bg: string; color: string }> = {
      Open: { bg: '#eff6ff', color: '#2563eb' },
      'In Progress': { bg: '#e0e7ff', color: '#3730a3' },
      Resolved: { bg: '#dcfce7', color: '#16a34a' },
      Closed: { bg: '#f3f4f6', color: '#4b5563' },
    };
    return colors[status] || { bg: '#f3f4f6', color: '#4b5563' };
  };

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, { bg: string; color: string }> = {
      Urgent: { bg: '#fef2f2', color: '#dc2626' },
      High: { bg: '#fef3c7', color: '#d97706' },
      Medium: { bg: '#fef9c3', color: '#b45309' },
      Low: { bg: '#f3f4f6', color: '#6b7280' },
    };
    return colors[priority] || { bg: '#f3f4f6', color: '#6b7280' };
  };

  const getAuthorName = (reply: any) => {
    if (reply.author_id === ticket?.customer_id && customerData) {
      return `${customerData.first_name} ${customerData.last_name ?? ''}`.trim();
    }
    const user = users.find(u => u.id === reply.author_id);
    return user ? `${user.first_name} ${user.last_name ?? ''}`.trim() : 'Unknown';
  };

  const getAuthorRole = (reply: any) => {
    if (reply.author_id === ticket?.customer_id) return 'Customer';
    return 'Staff';
  };
  return (
    <div>
      {/* Header */}
      <div className="crm-page-header" style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <button 
              className="crm-btn crm-btn-ghost" 
              onClick={() => navigate('/tickets')}
              style={{ padding: '8px 12px' }}
            >
              <ArrowLeft size={16} />
            </button>
            <span style={{ fontSize: 13, fontWeight: 500, color: '#6b7280' }}>#{ticket?.ticket_number || '—'}</span>
            <span style={{ background: getStatusColor(ticket?.status || '').bg, color: getStatusColor(ticket?.status || '').color, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600 }}>
              {ticket?.status || '—'}
            </span>
            <span style={{ background: getPriorityColor(ticket?.priority || '').bg, color: getPriorityColor(ticket?.priority || '').color, padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
              {ticket?.priority === 'Urgent' && <span style={{ fontSize: 10 }}>⚠</span>}
              {ticket?.priority || '—'}
            </span>
          </div>
          <h1 className="crm-page-title">{ticket?.subject || '—'}</h1>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button className="crm-btn crm-btn-ghost" style={{ background: 'white', border: '1px solid #e5e7eb' }} onClick={handleAssign}>
            <UserPlus size={14} /> Assign
          </button>
          <button className="crm-btn crm-btn-ghost" style={{ background: 'white', border: '1px solid #e5e7eb' }} onClick={handleClose} disabled={updateTicket.isPending}>
            <Ban size={14} /> Close
          </button>
          <button className="crm-btn crm-btn-primary" onClick={handleResolve} disabled={updateTicket.isPending}>
            <Check size={14} /> Resolve Ticket
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        {/* Left Col - Thread */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Ticket Replies */}
          {(ticket?.replies || []).map((reply) => {
            const authorName = getAuthorName(reply);
            const authorRole = getAuthorRole(reply);
            const isInternal = reply.is_internal_note;
            const initials = authorName.split(' ').filter(Boolean).slice(0, 2).map(n => n[0]).join('').toUpperCase();

            return (
              <div
                key={reply.id}
                style={{
                  background: isInternal ? '#fef9c3' : 'white',
                  borderRadius: 8,
                  border: isInternal ? '1px solid #fde047' : '1px solid #e5e7eb',
                  padding: '24px',
                  borderLeft: isInternal ? '4px solid #eab308' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: isInternal ? '#fef3c7' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isInternal ? '#b45309' : '#6b7280', fontWeight: 600, fontSize: 14 }}>
                      {initials || '?'}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>{authorName}</div>
                        {isInternal && (
                          <span style={{ fontSize: 10, fontWeight: 600, color: '#b45309', background: '#fef3c7', padding: '2px 6px', borderRadius: 4, border: '1px solid #fde68a' }}>
                            INTERNAL NOTE
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: isInternal ? '#854d0e' : '#6b7280' }}>
                        {authorRole} • {reply.created_at ? new Date(reply.created_at).toLocaleString() : '—'}
                      </div>
                    </div>
                  </div>
                  <MoreVertical size={16} color={isInternal ? '#ca8a04' : '#9ca3af'} style={{ cursor: 'pointer' }} />
                </div>

                <div style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
                  {reply.reply_text || '—'}
                </div>
              </div>
            );
          })}

          {/* Reply Box */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
            <div style={{ borderBottom: '1px solid #e5e7eb', padding: '12px 16px', display: 'flex', gap: 16, color: '#4b5563', background: '#f9fafb' }}>
              <div style={{ marginLeft: 'auto', position: 'relative' }}>
                <button
                  className="crm-btn crm-btn-ghost"
                  style={{ padding: '4px 8px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
                  onClick={() => setShowCannedResponses(!showCannedResponses)}
                >
                  <MessageSquare size={14} /> Canned Responses
                </button>
                {showCannedResponses && (
                  <div style={{
                    position: 'absolute', top: '100%', right: 0, marginTop: 4,
                    background: 'white', borderRadius: 8, border: '1px solid #e5e7eb',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)', minWidth: 280, zIndex: 10,
                  }}>
                    <div style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Canned Responses</span>
                      <button
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#2563eb', fontSize: 11, fontWeight: 500 }}
                        onClick={() => setShowCreateCanned(true)}
                      >
                        <Plus size={12} /> New
                      </button>
                    </div>
                    {cannedResponses.length === 0 ? (
                      <div style={{ padding: '12px', fontSize: 12, color: '#6b7280', textAlign: 'center' }}>
                        No canned responses yet
                      </div>
                    ) : (
                      <div style={{ maxHeight: 200, overflowY: 'auto' }}>
                        {cannedResponses.map((cr: any) => (
                          <div
                            key={cr.id}
                            style={{ padding: '10px 12px', borderBottom: '1px solid #f3f4f6', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                            onClick={() => handleInsertCannedResponse(cr.content)}
                          >
                            <div>
                              <div style={{ fontSize: 12, fontWeight: 500, color: '#111827' }}>{cr.title}</div>
                              <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 180 }}>
                                {cr.content}
                              </div>
                            </div>
                            <button
                              style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: 4 }}
                              onClick={(e) => { e.stopPropagation(); deleteCannedResponse.mutate(cr.id); }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <textarea 
              placeholder="Type your reply here..." 
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              style={{ width: '100%', border: 'none', padding: 16, minHeight: 120, fontSize: 14, outline: 'none', resize: 'vertical' }}
            />
            <div style={{ borderTop: '1px solid #e5e7eb', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#4b5563' }}>
                <div 
                  style={{ width: 36, height: 20, background: isInternalNote ? '#2563eb' : '#e5e7eb', borderRadius: 10, position: 'relative', cursor: 'pointer' }}
                  onClick={() => setIsInternalNote(!isInternalNote)}
                >
                  <div style={{ width: 16, height: 16, background: 'white', borderRadius: '50%', position: 'absolute', left: isInternalNote ? 18 : 2, top: 2, transition: 'left 0.2s' }} />
                </div>
                Add as Internal Note
              </div>
              <button className="crm-btn crm-btn-primary" onClick={handleSendReply} disabled={addReply.isPending}>
                <Send size={14} /> Send Reply
              </button>
            </div>
          </div>

          {/* Create Canned Response Modal */}
          {showCreateCanned && (
            <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={() => setShowCreateCanned(false)} />
              <div style={{ position: 'relative', background: 'white', borderRadius: 8, width: 450, padding: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Create Canned Response</h3>
                  <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={() => setShowCreateCanned(false)}>
                    <X size={18} />
                  </button>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Title</label>
                  <input
                    className="crm-filter-input"
                    style={{ width: '100%' }}
                    placeholder="e.g. Greeting"
                    value={newCannedTitle}
                    onChange={e => setNewCannedTitle(e.target.value)}
                  />
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Content</label>
                  <textarea
                    style={{ width: '100%', minHeight: 100, border: '1px solid #d1d5db', borderRadius: 6, padding: '8px 12px', fontSize: 13, resize: 'vertical' }}
                    placeholder="Enter the response content..."
                    value={newCannedContent}
                    onChange={e => setNewCannedContent(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button className="crm-btn crm-btn-ghost" onClick={() => setShowCreateCanned(false)}>Cancel</button>
                  <button className="crm-btn crm-btn-primary" onClick={handleCreateCannedResponse} disabled={createCannedResponse.isPending}>
                    {createCannedResponse.isPending ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Col */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {/* Ticket Details */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 20 }}>Ticket Details</h3>

            <div style={{ display: 'flex', marginBottom: 16 }}>
              <div style={{ width: 100, fontSize: 13, color: '#6b7280' }}>Customer</div>
              <div style={{ fontSize: 13, color: '#111827', fontWeight: 500 }}>
                {ticket?.customer_id ? (
                  <Link to={`/customers/${ticket.customer_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
                    {customerLabel || ticket.customer_id}
                  </Link>
                ) : (
                  <span style={{ fontWeight: 500 }}>—</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', marginBottom: 24 }}>
              <div style={{ width: 100, fontSize: 13, color: '#6b7280' }}>Created</div>
              <div style={{ fontSize: 13, color: '#111827' }}>
                {ticket?.created_at ? new Date(ticket.created_at).toLocaleString() : '—'}
              </div>
            </div>

            <div style={{ height: 1, background: '#e5e7eb', margin: '0 -20px 16px' }} />

            <div style={{ display: 'flex' }}>
              <div style={{ width: 100, fontSize: 13, color: '#6b7280' }}>SLA Status</div>
              <div style={{ fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                {ticket?.sla_breached ? (
                  <span style={{ color: '#dc2626' }}><AlertTriangle size={14} /> Breached</span>
                ) : ticket?.sla_due_date ? (
                  <span style={{ color: '#16a34a' }}>On Track</span>
                ) : (
                  <span style={{ color: '#9ca3af' }}>—</span>
                )}
              </div>
            </div>
          </div>

          {/* Assigned To */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827' }}>Assigned To</h3>
              <span style={{ fontSize: 12, color: '#2563eb', fontWeight: 500, cursor: 'pointer' }} onClick={handleAssign}>Edit</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#f9fafb', border: '1px solid #e5e7eb', padding: '12px', borderRadius: 6 }}>
              <div className="crm-avatar" style={{ width: 32, height: 32, fontSize: 12, background: '#e5e7eb', color: '#6b7280' }}>
                {assignedUser?.first_name ? `${assignedUser.first_name[0]}${assignedUser.last_name?.[0] || ''}`.toUpperCase() : '?'}
              </div>
              <div>
                <div style={{ fontSize: 13.5, fontWeight: 500, color: '#111827' }}>
                  {assignedUser ? `${assignedUser.first_name || ''} ${assignedUser.last_name ?? ''}`.trim() : 'Unassigned'}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  {assignedUser ? assignedUser.email || 'Staff' : ''}
                </div>
              </div>
            </div>
          </div>

          {/* Activity */}
          <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '20px' }}>
            <h3 style={{ fontSize: 15, fontWeight: 600, color: '#111827', marginBottom: 20 }}>Activity</h3>
            <ActivityTimeline entityType="Ticket" entityId={id!} />
          </div>
        </div>
      </div>

      {/* Assign Modal */}
      {isAssignOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={() => setIsAssignOpen(false)} />
          <div style={{ position: 'relative', background: 'white', borderRadius: 8, width: 400, padding: 24, maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Assign Ticket</h3>
              <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={() => setIsAssignOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', marginBottom: 16 }}>
              {users.length === 0 ? (
                <div style={{ padding: 12, fontSize: 13, color: '#6b7280', textAlign: 'center' }}>No users available</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <button
                    key="unassign"
                    style={{ textAlign: 'left', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6, background: 'white', cursor: 'pointer', fontSize: 13 }}
                    onClick={() => handleAssignSubmit('')}
                  >
                    Unassign
                  </button>
                  {users.map((user) => (
                    <button
                      key={user.id}
                      style={{ textAlign: 'left', padding: '10px 12px', border: '1px solid #e5e7eb', borderRadius: 6, background: ticket?.assigned_to === user.id ? '#eff6ff' : 'white', cursor: 'pointer', fontSize: 13 }}
                      onClick={() => handleAssignSubmit(user.id)}
                    >
                      {user.first_name} {user.last_name ?? ''} ({user.email})
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Close Confirm Dialog */}
      <ConfirmDialog
        isOpen={showCloseConfirm}
        onClose={() => setShowCloseConfirm(false)}
        onConfirm={confirmClose}
        title="Close Ticket"
        description="Are you sure you want to close this ticket? This action can be undone by reopening the ticket."
        confirmText="Close Ticket"
        cancelText="Cancel"
        variant="error"
        isLoading={updateTicket.isPending}
      />
    </div>
  );
}
