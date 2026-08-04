import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, RefreshCw, Plus, Tag, X, Mail, Reply, ChevronDown, ChevronUp } from 'lucide-react';
import { useCustomer, useUpdateCustomer, useDeleteCustomer } from '@/hooks/useCustomers';
import { useDeals, useCreateDeal } from '@/hooks/useDeals';
import { useInvoices, useCreateInvoice } from '@/hooks/useInvoices';
import { useTickets, useCreateTicket } from '@/hooks/useTickets';
import { useTags, useAssignTagToCustomer } from '@/hooks/useTags';
import { useEmailThread } from '@/hooks/useEmails';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { tagsApi } from '@/api/tags';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { CustomerFormDrawer } from '@/components/modules/CustomerFormDrawer';
import { DealFormDrawer } from '@/components/modules/DealFormDrawer';
import { InvoiceFormDrawer } from '@/components/modules/InvoiceFormDrawer';
import { TicketFormDrawer } from '@/components/modules/TicketFormDrawer';
import { SendEmailModal } from '@/components/common/SendEmailModal';
import { EmailThreadPanel } from '@/components/common/EmailThreadPanel';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';
import { DocumentsTab } from '@/components/common/DocumentsTab';

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 14, color: '#111827', fontWeight: 500 }}>{value ?? '—'}</div>
    </div>
  );
}

export function CustomerDetailPage() {
  const canRead = usePermission('customers:read');
  const canWrite = usePermission('customers:write');
  const canDelete = usePermission('customers:delete');
  const { currencySymbol } = useCurrency();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDealFormOpen, setIsDealFormOpen] = useState(false);
  const [isInvoiceFormOpen, setIsInvoiceFormOpen] = useState(false);
  const [isTicketFormOpen, setIsTicketFormOpen] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents' | 'activity' | 'emails'>('details');
  const [showSendEmailModal, setShowSendEmailModal] = useState(false);

  const { data: customer, isLoading, error, refetch } = useCustomer(id ?? '');
  const deleteCustomer = useDeleteCustomer();

  const createDeal = useCreateDeal();
  const createInvoice = useCreateInvoice();
  const createTicket = useCreateTicket();

  // Related data
  const { data: dealsData, isLoading: dealsLoading } = useDeals({ customer_id: id, limit: 10 });
  const { data: invoicesData, isLoading: invLoading } = useInvoices({ customer_id: id, limit: 10 });
  const { data: ticketsData, isLoading: tickLoading } = useTickets({ customer_id: id, limit: 10 });

  const [removingTag, setRemovingTag] = useState<string | null>(null);
  const [expandedEmails, setExpandedEmails] = useState<Set<string>>(new Set());
  const [showTagPicker, setShowTagPicker] = useState(false);
  const [tagSearch, setTagSearch] = useState('');

  const { data: tagsData } = useTags();
  const assignTagToCustomer = useAssignTagToCustomer();
  const tags = tagsData?.data ?? [];

  // Real email thread data from API
  const { data: emailThreads = [], isLoading: emailsLoading } = useEmailThread(customer?.email ? id ?? '' : '');

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={20} className="animate-spin" /> Loading customer...
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Customers. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ fontWeight: 600 }}>Failed to load customer</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/customers')}><ArrowLeft size={14} /> Back</button>
        </div>
      </div>
    );
  }

  const fullName = [customer.first_name, customer.last_name].filter(Boolean).join(' ');
  const deals = dealsData?.data ?? [];
  const invoices = invoicesData?.data ?? [];
  const tickets = ticketsData?.data ?? [];

  const handleDelete = () => {
    deleteCustomer.mutate(id!, { onSuccess: () => navigate('/customers') });
    setShowDeleteDialog(false);
  };

  const handleCreateDeal = (data: any) => {
    createDeal.mutate({ ...data, customer_id: id });
  };

  const handleCreateInvoice = (data: any) => {
    createInvoice.mutate({ ...data, customer_id: id });
  };

  const handleCreateTicket = (data: any) => {
    createTicket.mutate({ ...data, customer_id: id });
  };

  const handleRemoveTag = async (tagId: string) => {
    setRemovingTag(tagId);
    try {
      await tagsApi.removeFromCustomer(id!, tagId);
      qc.invalidateQueries({ queryKey: ['customer', id] });
      toast.success('Tag removed');
    } catch {
      toast.error('Failed to remove tag');
    } finally {
      setRemovingTag(null);
    }
  };

  const handleAssignTag = async (tagId: string) => {
    try {
      await tagsApi.assignToCustomer(id!, tagId);
      qc.invalidateQueries({ queryKey: ["customer", id] });
      toast.success("Tag assigned");
      setShowTagPicker(false);
      setTagSearch("");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to assign tag");
    }
  };

  const availableTags = customer ? tags.filter(t => !customer.tags.some(ct => ct.id === t.id)) : [];

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Link to="/customers" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: '#6b7280', textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Customers
        </Link>
      </div>

      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="crm-avatar" style={{ width: 48, height: 48, fontSize: 18, background: '#10b981', color: 'white' }}>
            {customer.first_name[0]}{customer.last_name?.[0] ?? ''}
          </div>
          <div>
            <h1 className="crm-page-title" style={{ marginBottom: 4 }}>{fullName}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{
                fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 10,
                background: customer.status === 'Active' ? '#eff6ff' : '#f3f4f6',
                color: customer.status === 'Active' ? '#2563eb' : '#6b7280',
              }}>
                {customer.status}
              </span>
              {customer.job_title && <span style={{ fontSize: 12, color: '#6b7280' }}>{customer.job_title}</span>}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="crm-btn crm-btn-secondary" onClick={() => navigate(`/deals?customer_id=${id}`)}>
            View Deals
          </button>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsDealFormOpen(true)}>
              <Plus size={14} /> New Deal
            </button>
          )}
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={() => setIsEditOpen(true)}>
              Edit
            </button>
          )}
          {canDelete && (
            <button className="crm-btn crm-btn-ghost" style={{ color: '#dc2626' }} onClick={() => setShowDeleteDialog(true)}>
              Delete
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e5e7eb', marginBottom: 16 }}>
        <button
          onClick={() => setActiveTab('details')}
          style={{
            padding: '12px 20px',
            fontSize: 13,
            fontWeight: 600,
            color: activeTab === 'details' ? '#2563eb' : '#6b7280',
            background: activeTab === 'details' ? '#eff6ff' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'details' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
          }}
          type="button"
        >
          Details
        </button>
        <button
          onClick={() => setActiveTab('documents')}
          style={{
            padding: '12px 20px',
            fontSize: 13,
            fontWeight: 600,
            color: activeTab === 'documents' ? '#2563eb' : '#6b7280',
            background: activeTab === 'documents' ? '#eff6ff' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'documents' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
          }}
          type="button"
        >
          Documents
        </button>
        <button
          onClick={() => setActiveTab('activity')}
          style={{
            padding: '12px 20px',
            fontSize: 13,
            fontWeight: 600,
            color: activeTab === 'activity' ? '#2563eb' : '#6b7280',
            background: activeTab === 'activity' ? '#eff6ff' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'activity' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
          }}
          type="button"
        >
          Activity
        </button>
        <button
          onClick={() => setActiveTab('emails')}
          style={{
            padding: '12px 20px',
            fontSize: 13,
            fontWeight: 600,
            color: activeTab === 'emails' ? '#2563eb' : '#6b7280',
            background: activeTab === 'emails' ? '#eff6ff' : 'transparent',
            border: 'none',
            borderBottom: activeTab === 'emails' ? '2px solid #2563eb' : '2px solid transparent',
            cursor: 'pointer',
          }}
          type="button"
        >
          Emails
        </button>
      </div>

      {activeTab === 'details' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        {/* Left */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Info */}
          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Customer Information</div></div>
            <div className="crm-card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <Field label="First Name" value={customer.first_name} />
                <Field label="Last Name" value={customer.last_name} />
                <Field label="Email" value={customer.email} />
                <Field label="Phone" value={customer.phone} />
                <Field label="Job Title" value={customer.job_title} />
                <Field label="Status" value={customer.status} />
                {customer.address && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: 11.5, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>Address</div>
                    <div style={{ fontSize: 14, color: '#111827' }}>
                      {[customer.address.street, customer.address.city, customer.address.state, customer.address.country].filter(Boolean).join(', ')}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tags */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Tags</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => setShowTagPicker(true)}>
                <Tag size={12} /> Assign Tag
              </button>
            </div>
            <div className="crm-card-body">
              {(customer.tags ?? []).length === 0 ? (
                <div style={{ color: '#9ca3af', fontSize: 13 }}>No tags assigned</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {customer.tags.map(tag => (
                    <span key={tag.id} style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6,
                      fontSize: 12, fontWeight: 500, padding: '4px 10px', borderRadius: 20,
                      background: tag.color ? `${tag.color}20` : '#f3f4f6',
                      color: tag.color ?? '#374151',
                      border: `1px solid ${tag.color ?? '#e5e7eb'}`,
                    }}>
                      {tag.name}
                      <button
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', opacity: removingTag === tag.id ? 0.5 : 1 }}
                        onClick={() => handleRemoveTag(tag.id)}
                        disabled={removingTag === tag.id}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Deals */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Deals</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => navigate(`/deals?customer_id=${id}`)}>View All</button>
            </div>
            <div className="crm-card-body">
              {dealsLoading ? <div style={{ color: '#9ca3af', fontSize: 13 }}>Loading...</div>
                : deals.length === 0 ? <div style={{ color: '#9ca3af', fontSize: 13 }}>No deals linked</div>
                : (
                  <table className="crm-table" style={{ marginBottom: 0 }}>
                    <thead><tr><th>NAME</th><th>STAGE</th><th>AMOUNT</th></tr></thead>
                    <tbody>
                      {deals.map(d => (
                        <tr key={d.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/deals/${d.id}`)}>
                          <td style={{ fontWeight: 500 }}>{d.name}</td>
                          <td><span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 10, background: '#f3f4f6' }}>{d.stage}</span></td>
                          <td>{d.amount != null ? `${currencySymbol}${Number(d.amount).toLocaleString()}` : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </div>
          </div>

          {/* Invoices */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Invoices</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => navigate(`/invoices?customer_id=${id}`)}>View All</button>
            </div>
            <div className="crm-card-body">
              {invLoading ? <div style={{ color: '#9ca3af', fontSize: 13 }}>Loading...</div>
                : invoices.length === 0 ? <div style={{ color: '#9ca3af', fontSize: 13 }}>No invoices linked</div>
                : (
                  <table className="crm-table" style={{ marginBottom: 0 }}>
                    <thead><tr><th>INVOICE #</th><th>STATUS</th><th>TOTAL</th></tr></thead>
                    <tbody>
                      {invoices.map(inv => (
                        <tr key={inv.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/invoices/${inv.id}`)}>
                          <td style={{ color: '#2563eb', fontWeight: 600 }}>{inv.invoice_number}</td>
                          <td><span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 10, background: inv.status === 'Paid' ? '#dcfce7' : inv.status === 'Overdue' ? '#fee2e2' : '#f3f4f6', color: inv.status === 'Paid' ? '#15803d' : inv.status === 'Overdue' ? '#dc2626' : '#374151' }}>{inv.status}</span></td>
                          <td>{currencySymbol}{Number(inv.total_amount).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </div>
          </div>

          {/* Tickets */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Support Tickets</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => navigate(`/tickets?customer_id=${id}`)}>View All</button>
            </div>
            <div className="crm-card-body">
              {tickLoading ? <div style={{ color: '#9ca3af', fontSize: 13 }}>Loading...</div>
                : tickets.length === 0 ? <div style={{ color: '#9ca3af', fontSize: 13 }}>No tickets linked</div>
                : (
                  <table className="crm-table" style={{ marginBottom: 0 }}>
                    <thead><tr><th>TICKET #</th><th>SUBJECT</th><th>STATUS</th></tr></thead>
                    <tbody>
                      {tickets.map(t => (
                        <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tickets/${t.id}`)}>
                          <td style={{ color: '#2563eb', fontWeight: 600 }}>#{t.ticket_number}</td>
                          <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t.subject}</td>
                          <td><span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 10, background: '#f3f4f6' }}>{t.status}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
            </div>
          </div>

          {/* Email Thread */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Email Thread</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}>
                <Mail size={12} /> Compose
              </button>
            </div>
            <div className="crm-card-body">
              {emailsLoading ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#6b7280', fontSize: 13, padding: 8 }}>
                  <div style={{ width: 16, height: 16, border: '2px solid #3b82f6', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Loading email history...
                </div>
              ) : emailThreads.length === 0 ? (
                <div style={{ color: '#9ca3af', fontSize: 13 }}>No email history</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {emailThreads.map((thread: any) => {
                    const threadId = thread.thread_id || thread.messages?.[0]?.id || 'unknown';
                    const isExpanded = expandedEmails.has(threadId);
                    const lastMsg = thread.messages?.[thread.messages.length - 1];

                    return (
                      <div
                        key={threadId}
                        style={{
                          border: '1px solid #e5e7eb',
                          borderRadius: 8,
                          overflow: 'hidden',
                          background: 'white',
                        }}
                      >
                        <div
                          style={{
                            padding: 12,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            borderBottom: isExpanded ? '1px solid #e5e7eb' : 'none',
                          }}
                          onClick={() => {
                            setExpandedEmails(prev => {
                              const newSet = new Set(prev);
                              if (newSet.has(threadId)) {
                                newSet.delete(threadId);
                              } else {
                                newSet.add(threadId);
                              }
                              return newSet;
                            });
                          }}
                        >
                          <div className="crm-avatar" style={{ width: 32, height: 32, fontSize: 12, flexShrink: 0, background: '#3b82f6', color: 'white' }}>
                            {(lastMsg?.from_email || 'U').charAt(0).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                              <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>
                                {thread.subject}
                              </span>
                              <span style={{ fontSize: 11, color: '#6b7280' }}>
                                {thread.message_count} message{thread.message_count !== 1 ? 's' : ''}
                              </span>
                            </div>
                            <div style={{ fontSize: 12, color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              Last activity: {thread.last_sent_at ? new Date(thread.last_sent_at).toLocaleDateString() : '—'}
                            </div>
                          </div>
                          {isExpanded ? <ChevronUp size={16} color="#6b7280" /> : <ChevronDown size={16} color="#6b7280" />}
                        </div>

                        {isExpanded && (
                          <div style={{ padding: 16, background: '#f9fafb', display: 'flex', flexDirection: 'column', gap: 12 }}>
                            {thread.messages?.map((msg: any) => (
                              <div key={msg.id} style={{ background: 'white', border: '1px solid #e5e7eb', borderRadius: 6, padding: 12 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                  <div style={{ fontSize: 12, color: '#374151', fontWeight: 500 }}>
                                    From: <span style={{ color: '#2563eb' }}>{msg.from_email || '—'}</span>
                                  </div>
                                  <span style={{ fontSize: 11, color: '#6b7280' }}>
                                    {msg.sent_at ? new Date(msg.sent_at).toLocaleDateString() : '—'}
                                  </span>
                                </div>
                                <div style={{ fontSize: 12, color: '#374151', marginBottom: 4 }}>
                                  To: <span style={{ color: '#2563eb' }}>{msg.to_email}</span>
                                </div>
                                <div style={{ fontSize: 11, marginTop: 6, padding: '4px 8px', background: '#f3f4f6', borderRadius: 4, display: 'inline-block' }}>
                                  Status: <span style={{ fontWeight: 600, color: msg.status === 'sent' ? '#10b981' : '#f59e0b' }}>{msg.status}</span>
                                </div>
                              </div>
                            ))}
                            <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '6px 12px', alignSelf: 'flex-start' }} onClick={() => setShowSendEmailModal(true)}>
                              <Reply size={12} /> Reply
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Quick Actions</div></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => setIsDealFormOpen(true)}>
                <Plus size={14} /> New Deal
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => setIsInvoiceFormOpen(true)}>
                <Plus size={14} /> New Invoice
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => setIsTicketFormOpen(true)}>
                <Plus size={14} /> New Ticket
              </button>
              <div style={{ borderTop: '1px solid #e5e7eb', margin: '4px 0' }}></div>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => navigate(`/deals?customer_id=${id}`)}>
                View Deals
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => navigate(`/invoices?customer_id=${id}`)}>
                View Invoices
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => navigate(`/tickets?customer_id=${id}`)}>
                View Tickets
              </button>
              <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => navigate(`/tasks?related_to_type=Customer&related_to_id=${id}`)}>
                View Tasks
              </button>
            </div>
          </div>

          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Summary</div></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Open Deals', value: deals.filter(d => !['Won', 'Lost'].includes(d.stage)).length },
                { label: 'Total Invoices', value: invoices.length },
                { label: 'Open Tickets', value: tickets.filter(t => !['Resolved', 'Closed'].includes(t.status)).length },
                { label: 'Total Revenue', value: `${currencySymbol}${invoices.filter(i => i.status === 'Paid').reduce((s, i) => s + i.total_amount, 0).toLocaleString()}` },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 13, color: '#6b7280' }}>{item.label}</span>
                  <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      )}

      {activeTab === 'documents' && (
        <div className="crm-card">
          <div className="crm-card-header">
            <div className="crm-card-title">Documents</div>
          </div>
          <div className="crm-card-body">
            <DocumentsTab entityType="customer" entityId={id!} />
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="crm-card">
          <div className="crm-card-header">
            <div className="crm-card-title">Activity</div>
          </div>
          <div className="crm-card-body">
            <ActivityTimeline entityType="Customer" entityId={id!} />
          </div>
        </div>
      )}

      {activeTab === 'emails' && (
        <div className="crm-card">
          <div className="crm-card-header">
            <div className="crm-card-title">Emails</div>
          </div>
          <div className="crm-card-body">
            <EmailThreadPanel contactId={customer?.email || id!} />
          </div>
        </div>
      )}

      <CustomerFormDrawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        mode="edit"
        initialData={customer}
      />

      <DealFormDrawer
        isOpen={isDealFormOpen}
        onClose={() => setIsDealFormOpen(false)}
        onSubmit={handleCreateDeal}
        initialData={{ customer_id: id }}
      />

      <InvoiceFormDrawer
        isOpen={isInvoiceFormOpen}
        onClose={() => setIsInvoiceFormOpen(false)}
        onSubmit={handleCreateInvoice}
        initialData={{ customer_id: id }}
      />

      <TicketFormDrawer
        isOpen={isTicketFormOpen}
        onClose={() => setIsTicketFormOpen(false)}
      />

      <Dialog isOpen={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} title="Delete Customer">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete customer "{fullName}"? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>

      <Dialog isOpen={showTagPicker} onClose={() => setShowTagPicker(false)} title="Assign Tag">
        <div style={{ padding: '20px 0' }}>
          <input
            type="text"
            placeholder="Search tags..."
            value={tagSearch}
            onChange={e => setTagSearch(e.target.value)}
            style={{ width: '100%', padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: 6, marginBottom: 16 }}
          />
          <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {availableTags.filter(t => t.name.toLowerCase().includes(tagSearch.toLowerCase())).map(tag => (
              <button
                key={tag.id}
                onClick={() => handleAssignTag(tag.id)}
                style={{
                  padding: '8px 12px',
                  border: '1px solid #e5e7eb',
                  borderRadius: 6,
                  background: 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: tag.color || '#6b7280' }}></div>
                {tag.name}
              </button>
            ))}
            {availableTags.filter(t => t.name.toLowerCase().includes(tagSearch.toLowerCase())).length === 0 && (
              <div style={{ color: '#6b7280', textAlign: 'center', padding: 16 }}>
                {tagSearch ? 'No matching tags' : 'No available tags'}
              </div>
            )}
          </div>
        </div>
      </Dialog>

      {/* Send Email Modal */}
      <SendEmailModal
        isOpen={showSendEmailModal}
        onClose={() => setShowSendEmailModal(false)}
        toEmail={customer?.email || ''}
        relatedEntity={{ type: 'customer', id: customer?.id || '' }}
      />
    </div>
  );
}
