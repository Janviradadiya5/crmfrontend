import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, User, Building2, Tag, Calendar, RefreshCw, Loader2, AlertCircle, Copy, MessageSquare, Clock, FileText, MoreVertical, CheckCircle, X } from 'lucide-react';
import { useLead, useConvertLead, useDeleteLead, useUpdateLead } from '@/hooks/useLeads';
import { useUsers } from '@/hooks/useUsers';
import { usePermission } from '@/hooks/usePermission';
import { LeadFormDrawer } from '@/components/modules/LeadFormDrawer';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';
import { SendEmailModal } from '@/components/common/SendEmailModal';
import { EmailThreadPanel } from '@/components/common/EmailThreadPanel';
import { toast } from 'sonner';
import type { LeadUpdate } from '@/types/lead';

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  New:        { bg: '#eff6ff', color: '#2563eb' },
  Contacted:  { bg: '#fef3c7', color: '#d97706' },
  Qualified:  { bg: '#f0fdf4', color: '#16a34a' },
  Proposal:   { bg: '#f5f3ff', color: '#7c3aed' },
  Won:        { bg: '#dcfce7', color: '#15803d' },
  Lost:       { bg: '#fee2e2', color: '#dc2626' },
};

function Field({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 14, color: '#111827', fontWeight: 500 }}>{value ?? '—'}</div>
    </div>
  );
}

export function LeadDetailPage() {
  const canRead = usePermission('leads:read');
  const canWrite = usePermission('leads:write');
  const canDelete = usePermission('leads:delete');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: lead, isLoading, error, refetch } = useLead(id ?? '');
  const { data: usersData } = useUsers();
  const convertLead = useConvertLead(id ?? '');
  const deleteLead = useDeleteLead();
  const updateLead = useUpdateLead(id ?? '');
  const [editOpen, setEditOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'activity' | 'emails'>('details');
  const [showConvertDialog, setShowConvertDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showSendEmailModal, setShowSendEmailModal] = useState(false);

  const users = usersData?.data ?? [];
  const owner = users.find(u => u.id === lead?.owner_id);
  const ownerName = owner ? `${owner.first_name} ${owner.last_name}` : 'Unassigned';

  // ── Loading ────────────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={20} className="animate-spin" />
        Loading lead...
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
          You do not have permission to access Leads. Please contact your administrator.
        </p>
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────
  if (error || !lead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 14 }}>
        <AlertCircle size={36} color="#dc2626" />
        <div style={{ color: '#374151', fontWeight: 600 }}>Failed to load lead</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}>
            <RefreshCw size={14} /> Retry
          </button>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/leads')}>
            <ArrowLeft size={14} /> Back to Leads
          </button>
        </div>
      </div>
    );
  }

  // ── Derived ───────────────────────────────────────────────────────────────
  const fullName = [lead.first_name, lead.last_name].filter(Boolean).join(' ');
  const statusStyle = STATUS_COLORS[lead.status] ?? { bg: '#f3f4f6', color: '#374151' };
  const isConverted = !!lead.converted_to_customer_id;

  const handleConvert = () => {
    setShowConvertDialog(true);
  };

  const handleConfirmConvert = () => {
    convertLead.mutate(lead.version, {
      onSuccess: (data) => {
        setShowConvertDialog(false);
        navigate(`/customers/${data.customer_id}`);
      },
    });
  };

  const handleDelete = () => {
    setShowDeleteDialog(true);
  };

  const handleConfirmDelete = () => {
    deleteLead.mutate(id!, {
      onSuccess: () => {
        setShowDeleteDialog(false);
        navigate('/leads');
      },
    });
  };

  const handleUpdate = (data: any) => {
    updateLead.mutate({ data, version: lead.version });
  };

  const handleCall = () => {
    if (lead.phone) window.location.href = `tel:${lead.phone}`;
    else toast.error('No phone number on record');
  };

  const handleEmail = () => {
    if (lead.email) window.location.href = `mailto:${lead.email}`;
    else toast.error('No email address on record');
  };

  const handleCopyEmail = () => {
    if (lead.email) {
      navigator.clipboard.writeText(lead.email);
      toast.success('Email copied to clipboard');
    } else {
      toast.error('No email address on record');
    }
  };

  const handleCopyPhone = () => {
    if (lead.phone) {
      navigator.clipboard.writeText(lead.phone);
      toast.success('Phone copied to clipboard');
    } else {
      toast.error('No phone number on record');
    }
  };

  const handleStatusChange = (newStatus: string) => {
    updateLead.mutate({ data: { status: newStatus as any }, version: lead.version }, {
      onSuccess: () => {
        toast.success(`Status changed to ${newStatus}`);
        setShowStatusMenu(false);
      },
    });
  };

  return (
    <div>
      {/* Back nav */}
      <div style={{ marginBottom: 20 }}>
        <Link to="/leads" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: '#6b7280', textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Leads
        </Link>
      </div>

      {/* Page header */}
      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="crm-avatar" style={{ width: 48, height: 48, fontSize: 18, background: '#2563eb', color: 'white' }}>
            {lead.first_name?.[0]?.toUpperCase()}{lead.last_name?.[0]?.toUpperCase()}
          </div>
          <div>
            <h1 className="crm-page-title" style={{ marginBottom: 4 }}>{fullName}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {canWrite && (
                <div style={{ position: 'relative' }}>
                  <button
                    onClick={() => setShowStatusMenu(!showStatusMenu)}
                    style={{
                      fontSize: 11.5, fontWeight: 600, padding: '4px 12px', borderRadius: 12,
                      background: statusStyle.bg, color: statusStyle.color,
                      border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4
                    }}
                  >
                    {lead.status} <MoreVertical size={12} />
                  </button>
                  {showStatusMenu && (
                    <div style={{
                      position: 'absolute', top: '100%', left: 0, marginTop: 4,
                      background: 'white', border: '1px solid #e5e7eb', borderRadius: 8,
                      boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 100,
                      minWidth: 140, padding: 4
                    }}>
                      {['New', 'Contacted', 'Qualified', 'Lost'].map(status => (
                        <button
                          key={status}
                          onClick={() => handleStatusChange(status)}
                          style={{
                            width: '100%', padding: '8px 12px', textAlign: 'left',
                            fontSize: 13, border: 'none', background: 'transparent',
                            cursor: 'pointer', borderRadius: 4,
                            color: status === lead.status ? '#2563eb' : '#374151',
                            fontWeight: status === lead.status ? 600 : 400
                          }}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {!canWrite && (
                <div style={{
                  fontSize: 11.5, fontWeight: 600, padding: '4px 12px', borderRadius: 12,
                  background: statusStyle.bg, color: statusStyle.color
                }}>
                  {lead.status}
                </div>
              )}
              {lead.source && (
                <span style={{ fontSize: 12, color: '#6b7280' }}>via {lead.source}</span>
              )}
              {isConverted && (
                <span style={{ fontSize: 11.5, fontWeight: 600, padding: '3px 10px', borderRadius: 12, background: '#dcfce7', color: '#15803d' }}>
                  Converted
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button className="crm-btn crm-btn-ghost" onClick={handleCall} title="Call Lead">
            <Phone size={14} /> Call
          </button>
          <button className="crm-btn crm-btn-ghost" onClick={handleCopyEmail} title="Copy Email">
            <Copy size={14} /> Copy Email
          </button>
          <button className="crm-btn crm-btn-ghost" onClick={handleCopyPhone} title="Copy Phone">
            <Copy size={14} />
          </button>
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={() => setEditOpen(true)} title="Edit Lead">
              Edit
            </button>
          )}
          {canWrite && !isConverted && (
            <button
              className="crm-btn crm-btn-primary"
              onClick={handleConvert}
              disabled={convertLead.isPending}
              title="Convert to Customer"
            >
              {convertLead.isPending ? <Loader2 size={14} className="animate-spin" /> : null}
              Convert
            </button>
          )}
          {canDelete && (
            <button
              className="crm-btn crm-btn-ghost"
              style={{ color: '#dc2626', borderColor: '#fca5a5' }}
              onClick={handleDelete}
              disabled={deleteLead.isPending}
              title="Delete Lead"
            >
              {deleteLead.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Delete'}
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
        {/* Left: Info + Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Tabbed Card */}
          <div className="crm-card">
            <div style={{ display: 'flex', gap: 0, borderBottom: '1px solid #e5e7eb' }}>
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
              >
                Details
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
              >
                Emails
              </button>
            </div>

            {activeTab === 'details' && (
              <div className="crm-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                  <Field label="First Name" value={lead.first_name} />
                  <Field label="Last Name" value={lead.last_name} />
                  <Field label="Email" value={lead.email} />
                  <Field label="Phone" value={lead.phone} />
                  <Field label="Company" value={lead.company_name} />
                  <Field label="Source" value={lead.source} />
                  <Field label="Lead Score" value={lead.score} />
                  <Field label="Owner" value={ownerName} />
                  {lead.lost_reason && <Field label="Lost Reason" value={lead.lost_reason} />}
                  {lead.converted_at && (
                    <Field label="Converted At" value={new Date(lead.converted_at).toLocaleDateString()} />
                  )}
                  <Field
                    label="Created"
                    value={lead.status_changed_at
                      ? new Date(lead.status_changed_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                      : '—'}
                  />
                  <Field label="Version" value={lead.version} />
                </div>
              </div>
            )}

            {activeTab === 'activity' && (
              <div className="crm-card-body" style={{ padding: 0 }}>
                <ActivityTimeline entityType="Lead" entityId={id!} />
              </div>
            )}

            {activeTab === 'emails' && (
              <div className="crm-card-body" style={{ padding: 0 }}>
                <EmailThreadPanel contactId={lead.email || id!} />
              </div>
            )}
          </div>

          {/* Converted Customer link */}
          {isConverted && (
            <div className="crm-card" style={{ border: '1px solid #bbf7d0' }}>
              <div className="crm-card-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: 13.5, color: '#15803d', fontWeight: 600 }}>
                  ✓ Converted to Customer
                </span>
                <Link
                  to={`/customers/${lead.converted_to_customer_id}`}
                  style={{ fontSize: 13, color: '#2563eb', fontWeight: 600, textDecoration: 'none' }}
                >
                  View Customer →
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right: Quick actions + meta */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Quick actions */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Quick Actions</div>
            </div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {[
                { icon: <Phone size={14} />, label: 'Call Lead', action: handleCall },
                { icon: <Mail size={14} />, label: 'Send Email', action: handleEmail },
                { icon: <Copy size={14} />, label: 'Copy Contact Info', action: () => { handleCopyEmail(); handleCopyPhone(); } },
                { icon: <User size={14} />, label: 'Edit Lead', action: () => setEditOpen(true) },
                { icon: <Calendar size={14} />, label: 'Create Task', action: () => navigate(`/tasks?related_to_type=Lead&related_to_id=${id}`) },
                { icon: <MessageSquare size={14} />, label: 'Add Note', action: () => toast.info('Note feature coming soon') },
                { icon: <FileText size={14} />, label: 'View Activity', action: () => setActiveTab('activity') },
              ].map(item => (
                <button
                  key={item.label}
                  className="crm-btn crm-btn-ghost"
                  style={{ justifyContent: 'flex-start', gap: 10 }}
                  onClick={item.action}
                >
                  {item.icon} {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Key stats */}
          <div className="crm-card">
            <div className="crm-card-header">
              <div className="crm-card-title">Lead Stats</div>
            </div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { label: 'Lead Score', value: lead.score != null ? `${lead.score} / 100` : '—', icon: <Tag size={14} /> },
                { label: 'Company', value: lead.company_name ?? '—', icon: <Building2 size={14} /> },
                { label: 'Tenant', value: lead.tenant_id?.slice(0, 8) + '...', icon: <User size={14} /> },
              ].map(item => (
                <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ color: '#6b7280' }}>{item.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.04em' }}>{item.label}</div>
                    <div style={{ fontSize: 13.5, color: '#111827', fontWeight: 500 }}>{item.value}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Edit drawer */}
      <LeadFormDrawer
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={{
          first_name: lead.first_name,
          last_name: lead.last_name ?? '',
          email: lead.email ?? '',
          phone: lead.phone ?? '',
          company_name: lead.company_name ?? '',
          status: lead.status,
          source: lead.source ?? 'Website',
        }}
      />

      {/* Convert Confirm Dialog */}
      <ConfirmDialog
        isOpen={showConvertDialog}
        onClose={() => setShowConvertDialog(false)}
        onConfirm={handleConfirmConvert}
        title="Convert to Customer"
        description={`Convert "${fullName}" to a customer? This cannot be undone.`}
        confirmText="Convert"
        isLoading={convertLead.isPending}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Lead"
        description={`Delete "${fullName}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="error"
        isLoading={deleteLead.isPending}
      />

      {/* Send Email Modal */}
      <SendEmailModal
        isOpen={showSendEmailModal}
        onClose={() => setShowSendEmailModal(false)}
        toEmail={lead?.email || ''}
        relatedEntity={{ type: 'lead', id: lead?.id || '' }}
      />
    </div>
  );
}
