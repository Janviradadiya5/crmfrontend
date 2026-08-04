import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Loader2, AlertCircle, RefreshCw, DollarSign, Calendar, User, Percent, RotateCcw, Clock, Mail } from 'lucide-react';
import { useDeal, useUpdateDeal, useDeleteDeal, useReopenDeal } from '@/hooks/useDeals';
import { useInvoices, useCreateInvoice } from '@/hooks/useInvoices';
import { useQuotations, useCreateQuotation } from '@/hooks/useQuotations';
import { useCustomers } from '@/hooks/useCustomers';
import { useCompanies } from '@/hooks/useCompanies';
import { useUsers } from '@/hooks/useUsers';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { DealFormDrawer } from '@/components/modules/DealFormDrawer';
import { InvoiceFormDrawer } from '@/components/modules/InvoiceFormDrawer';
import { QuotationFormDrawer } from '@/components/modules/QuotationFormDrawer';
import { SendEmailModal } from '@/components/common/SendEmailModal';
import { EmailThreadPanel } from '@/components/common/EmailThreadPanel';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';
import { DocumentsTab } from '@/components/common/DocumentsTab';
import type { DealCreate } from '@/types/deal';
import { toast } from 'sonner';

const STAGE_COLORS: Record<string, { bg: string; color: string }> = {
  New:          { bg: '#eff6ff', color: '#2563eb' },
  Contacted:    { bg: '#fef3c7', color: '#d97706' },
  Qualified:    { bg: '#f0fdf4', color: '#16a34a' },
  Proposal:     { bg: '#f5f3ff', color: '#7c3aed' },
  Negotiation:  { bg: '#fff7ed', color: '#c2410c' },
  Won:          { bg: '#dcfce7', color: '#15803d' },
  Lost:         { bg: '#fee2e2', color: '#dc2626' },
};

function Field({ label, value, children }: { label: string; value?: string | number | null; children?: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 14, color: '#111827', fontWeight: 500 }}>{children ?? (value ?? '—')}</div>
    </div>
  );
}

export function DealDetailPage() {
  const canRead = usePermission('deals:read');
  const canWrite = usePermission('deals:write');
  const canDelete = usePermission('deals:delete');
  const { currencySymbol } = useCurrency();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showWonDialog, setShowWonDialog] = useState(false);
  const [showLostDialog, setShowLostDialog] = useState(false);
  const [lostReason, setLostReason] = useState('');
  const [invoiceFormOpen, setInvoiceFormOpen] = useState(false);
  const [quotationFormOpen, setQuotationFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents' | 'activity' | 'emails'>('details');
  const [showSendEmailModal, setShowSendEmailModal] = useState(false);

  const { data: deal, isLoading, error, refetch } = useDeal(id ?? '');
  const updateDeal = useUpdateDeal(id ?? '');
  const deleteDeal = useDeleteDeal();
  const reopenDeal = useReopenDeal(id ?? '');
  const createInvoice = useCreateInvoice();
  const createQuotation = useCreateQuotation();

  // Load related invoices and quotations filtered by deal_id
  const { data: invoicesData, isLoading: invLoading } = useInvoices({ deal_id: id, limit: 20 });
  const { data: quotationsData, isLoading: quotLoading } = useQuotations({ deal_id: id, limit: 20 });

  // Load entities for name lookups
  const { data: customersData } = useCustomers({ limit: 100 });
  const { data: companiesData } = useCompanies({ limit: 100 });
  const { data: usersData } = useUsers();

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={20} className="animate-spin" /> Loading deal...
      </div>
    );
  }

  // ── Permission Check ────────────────────────────────────────────────────────
  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Deals. Please contact your administrator.
        </p>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !deal) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 14 }}>
        <AlertCircle size={36} color="#dc2626" />
        <div style={{ color: '#374151', fontWeight: 600 }}>Failed to load deal</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}>
            <RefreshCw size={14} /> Retry
          </button>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/deals')}>
            <ArrowLeft size={14} /> Back to Deals
          </button>
        </div>
      </div>
    );
  }

  const stageStyle = STAGE_COLORS[deal.stage] ?? { bg: '#f3f4f6', color: '#374151' };

  const invoices = invoicesData?.data ?? [];
  const quotations = quotationsData?.data ?? [];

  const handleUpdate = (data: DealCreate) => {
    updateDeal.mutate({ data, version: deal.version });
    setEditOpen(false);
  };

  const handleDelete = () => {
    deleteDeal.mutate(id!, { onSuccess: () => navigate('/deals') });
    setShowDeleteDialog(false);
  };

  const handleMarkWon = () => {
    updateDeal.mutate({ data: { stage: 'Won' }, version: deal.version });
    setShowWonDialog(false);
  };

  const handleMarkLost = () => {
    updateDeal.mutate({ data: { stage: 'Lost', lost_reason: lostReason as any }, version: deal.version });
    setShowLostDialog(false);
    setLostReason('');
  };

  const handleReopen = () => {
    reopenDeal.mutate(deal.version);
  };

  const handleCreateInvoice = (data: any) => {
    createInvoice.mutate({ ...data, deal_id: id, customer_id: deal.customer_id });
  };

  const handleCreateQuotation = (data: any) => {
    createQuotation.mutate({ ...data, deal_id: id, customer_id: deal.customer_id });
  };

  const getCustomerById = (customerId: string) => {
    return customersData?.data?.find(c => c.id === customerId);
  };

  const getCompanyById = (companyId: string) => {
    return companiesData?.data?.find(c => c.id === companyId);
  };

  const getUserById = (userId: string) => {
    return usersData?.data?.find(u => u.id === userId);
  };

  const customer = deal.customer_id ? getCustomerById(deal.customer_id) : null;
  const company = deal.company_id ? getCompanyById(deal.company_id) : null;
  const owner = deal.owner_id ? getUserById(deal.owner_id) : null;

  // Calculate rotting days
  const getRottingDays = () => {
    if (!deal.stage_changed_at || deal.stage === 'Won' || deal.stage === 'Lost') return null;
    const stageChanged = new Date(deal.stage_changed_at);
    const now = new Date();
    const daysDiff = Math.floor((now.getTime() - stageChanged.getTime()) / (1000 * 60 * 60 * 24));
    return daysDiff > 14 ? daysDiff : null;
  };

  const rottingDays = getRottingDays();

  return (
    <div>
      {/* Back nav */}
      <div style={{ marginBottom: 20 }}>
        <Link to="/deals" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: '#6b7280', textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Deals
        </Link>
      </div>

      {/* Rotting deal banner */}
      {rottingDays && (
        <div style={{
          marginBottom: 20,
          padding: '12px 16px',
          background: '#fef3c7',
          border: '1px solid #f59e0b',
          borderRadius: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          color: '#92400e',
          fontSize: 13,
        }}>
          <Clock size={16} />
          <span>No stage change in {rottingDays} days — consider following up or updating this deal.</span>
        </div>
      )}

      {/* Page header */}
      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="crm-page-title" style={{ marginBottom: 6 }}>{deal.name}</h1>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 12, background: stageStyle.bg, color: stageStyle.color }}>
              {deal.stage}
            </span>
            {deal.amount != null && (
              <span style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>
                {currencySymbol}{Number(deal.amount).toLocaleString()}
              </span>
            )}
            {deal.probability != null && (
              <span style={{ fontSize: 12, color: '#6b7280' }}>{deal.probability}% probability</span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {canWrite && deal.stage !== 'Won' && deal.stage !== 'Lost' && (
            <>
              <button
                className="crm-btn crm-btn-secondary"
                onClick={() => setShowWonDialog(true)}
              >
                Mark as Won
              </button>
              <button
                className="crm-btn crm-btn-secondary"
                style={{ color: '#dc2626' }}
                onClick={() => setShowLostDialog(true)}
              >
                Mark as Lost
              </button>
            </>
          )}
          {canWrite && deal.stage === 'Lost' && (
            <button
              className="crm-btn crm-btn-primary"
              onClick={handleReopen}
              disabled={reopenDeal.isPending}
            >
              <RotateCcw size={14} /> {reopenDeal.isPending ? 'Reopening...' : 'Reopen Deal'}
            </button>
          )}
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={() => setEditOpen(true)}>Edit</button>
          )}
          {canDelete && (
            <button
              className="crm-btn crm-btn-ghost"
              style={{ color: '#dc2626' }}
              onClick={() => setShowDeleteDialog(true)}
              disabled={deleteDeal.isPending}
            >
              {deleteDeal.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Delete'}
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
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Deal info */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Deal Information</div>
            </div>
            <div className="crm-card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <Field label="Deal Name" value={deal.name} />
                <Field label="Stage" value={deal.stage} />
                <Field label="Amount" value={deal.amount != null ? `${currencySymbol}${Number(deal.amount).toLocaleString()}` : undefined} />
                <Field label="Probability" value={deal.probability != null ? `${deal.probability}%` : undefined} />
                <Field label="Expected Close" value={deal.expected_close_date ? new Date(deal.expected_close_date).toLocaleDateString() : undefined} />
                <Field label="Actual Close" value={deal.actual_close_date ? new Date(deal.actual_close_date).toLocaleDateString() : undefined} />
                <Field label="Customer">
                  {customer && (
                    <Link to={`/customers/${deal.customer_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
                      {customer.first_name} {customer.last_name ?? ''}
                    </Link>
                  )}
                </Field>
                <Field label="Company">
                  {company && (
                    <Link to={`/companies/${deal.company_id}`} style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>
                      {company.name}
                    </Link>
                  )}
                </Field>
                <Field label="Owner" value={owner ? `${owner.first_name} ${owner.last_name}` : undefined} />
                {deal.lost_reason && <Field label="Lost Reason" value={deal.lost_reason} />}
              </div>
            </div>
          </div>

          {/* Quotations */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Quotations</div>
              <button className="crm-btn crm-btn-ghost" style={{ fontSize: 12, padding: '4px 10px' }}
                onClick={() => navigate(`/quotations?deal_id=${id}`)}>
                View All
              </button>
            </div>
            <div className="crm-card-body">
              {quotLoading ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '16px 0' }}>Loading...</div>
              ) : quotations.length === 0 ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '16px 0', fontSize: 13 }}>No quotations linked to this deal</div>
              ) : (
                <table className="crm-table" style={{ marginBottom: 0 }}>
                  <thead>
                    <tr>
                      <th>QUOTE #</th>
                      <th>TOTAL</th>
                      <th>STATUS</th>
                      <th>DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotations.map((q: any) => (
                      <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/quotations/${q.id}`)}>
                        <td style={{ color: '#2563eb', fontWeight: 600 }}>{q.quotation_number}</td>
                        <td>{currencySymbol}{Number(q.total_amount ?? 0).toLocaleString()}</td>
                        <td><span style={{ fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 10, background: '#f3f4f6' }}>{q.status}</span></td>
                        <td style={{ color: '#6b7280', fontSize: 12 }}>{q.created_at ? new Date(q.created_at).toLocaleDateString() : '—'}</td>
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
                onClick={() => navigate(`/invoices?deal_id=${id}`)}>
                View All
              </button>
            </div>
            <div className="crm-card-body">
              {invLoading ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '16px 0' }}>Loading...</div>
              ) : invoices.length === 0 ? (
                <div style={{ color: '#9ca3af', textAlign: 'center', padding: '16px 0', fontSize: 13 }}>No invoices linked to this deal</div>
              ) : (
                <table className="crm-table" style={{ marginBottom: 0 }}>
                  <thead>
                    <tr>
                      <th>INVOICE #</th>
                      <th>TOTAL</th>
                      <th>STATUS</th>
                      <th>DUE DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoices.map((inv) => (
                      <tr key={inv.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/invoices/${inv.id}`)}>
                        <td style={{ color: '#2563eb', fontWeight: 600 }}>{inv.invoice_number}</td>
                        <td>{currencySymbol}{Number(inv.total_amount ?? 0).toLocaleString()}</td>
                        <td>
                          <span style={{
                            fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 10,
                            background: inv.status === 'Paid' ? '#dcfce7' : inv.status === 'Overdue' ? '#fee2e2' : '#f3f4f6',
                            color: inv.status === 'Paid' ? '#15803d' : inv.status === 'Overdue' ? '#dc2626' : '#374151',
                          }}>
                            {inv.status}
                          </span>
                        </td>
                        <td style={{ color: '#6b7280', fontSize: 12 }}>
                          {inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>

        {/* Right column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Quick actions */}
          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Quick Actions</div></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: <DollarSign size={14} />, label: 'Create Invoice', link: `/invoices?deal_id=${id}` },
                { icon: <Calendar size={14} />, label: 'Create Quotation', link: `/quotations?deal_id=${id}` },
                { icon: <User size={14} />, label: 'Create Task', link: `/tasks?related_to_type=Deal&related_to_id=${id}` },
              ].map(item => (
                <button
                  key={item.label}
                  className="crm-btn crm-btn-ghost"
                  style={{ justifyContent: 'flex-start', gap: 10 }}
                  onClick={() => navigate(item.link)}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Deal meta */}
          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Deal Summary</div></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Stage</span>
                <span style={{ fontSize: 13, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: stageStyle.bg, color: stageStyle.color }}>
                  {deal.stage}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Win Probability</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Percent size={12} color="#6b7280" />
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{deal.probability ?? 0}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Quotations</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{quotations.length}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#6b7280' }}>Invoices</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{invoices.length}</span>
              </div>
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
            <DocumentsTab entityType="deal" entityId={id!} />
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="crm-card">
          <div className="crm-card-header">
            <div className="crm-card-title">Activity</div>
          </div>
          <div className="crm-card-body">
            <ActivityTimeline entityType="Deal" entityId={id!} />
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

      {/* Edit drawer */}
      <DealFormDrawer
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={{
          name: deal.name,
          amount: deal.amount?.toString(),
          stage: deal.stage,
          probability: deal.probability?.toString(),
          expected_close_date: deal.expected_close_date ?? '',
          customer_id: deal.customer_id ?? '',
          company_id: deal.company_id ?? '',
          owner_id: deal.owner_id,
          lost_reason: deal.lost_reason ?? '',
        }}
      />

      {/* Delete Dialog */}
      <Dialog isOpen={showDeleteDialog} onClose={() => setShowDeleteDialog(false)} title="Delete Deal">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete deal "{deal.name}"? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>

      {/* Mark as Won Dialog */}
      <Dialog isOpen={showWonDialog} onClose={() => setShowWonDialog(false)} title="Mark as Won">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to mark deal "{deal.name}" as Won?
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowWonDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-green-600 text-white hover:bg-green-700" onClick={handleMarkWon}>Mark as Won</Button>
          </div>
        </div>
      </Dialog>

      {/* Mark as Lost Dialog */}
      <Dialog isOpen={showLostDialog} onClose={() => setShowLostDialog(false)} title="Mark as Lost">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to mark deal "{deal.name}" as Lost? Please provide a reason.
          </p>
          <select
            value={lostReason}
            onChange={(e) => setLostReason(e.target.value)}
            className="w-full h-10 px-3 border border-gray-300 rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 text-sm bg-white mb-4"
          >
            <option value="">Select reason...</option>
            <option value="Price">Price</option>
            <option value="Competitor">Competitor</option>
            <option value="No Budget">No Budget</option>
            <option value="Timing">Timing</option>
            <option value="Lost Interest">Lost Interest</option>
            <option value="Other">Other</option>
          </select>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowLostDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={handleMarkLost} disabled={!lostReason}>Mark as Lost</Button>
          </div>
        </div>
      </Dialog>

      {/* Invoice Form Drawer */}
      <InvoiceFormDrawer
        isOpen={invoiceFormOpen}
        onClose={() => setInvoiceFormOpen(false)}
        onSubmit={handleCreateInvoice}
        initialData={{ deal_id: id, customer_id: deal.customer_id || undefined }}
      />

      {/* Quotation Form Drawer */}
      <QuotationFormDrawer
        isOpen={quotationFormOpen}
        onClose={() => setQuotationFormOpen(false)}
        onSubmit={handleCreateQuotation}
        initialData={{ deal_id: id, customer_id: deal.customer_id || undefined }}
      />

      {/* Send Email Modal */}
      <SendEmailModal
        isOpen={showSendEmailModal}
        onClose={() => setShowSendEmailModal(false)}
        toEmail={customer?.email || ''}
        relatedEntity={{ type: 'deal', id: deal?.id || '' }}
      />
    </div>
  );
}
