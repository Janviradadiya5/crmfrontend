import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Phone, Mail, Building, Loader2, AlertCircle, RefreshCw, Edit2 } from 'lucide-react';
import { useContact, useUpdateContact, useDeleteContact } from '@/hooks/useContacts';
import { useCompany } from '@/hooks/useCompanies';
import { ContactFormDrawer } from '@/components/modules/ContactFormDrawer';
import { usePermission } from '@/hooks/usePermission';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DocumentsTab } from '@/components/common/DocumentsTab';
import { ActivityTimeline } from '@/components/common/ActivityTimeline';
import type { ContactCreate } from '@/types/contact';

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <div style={{ fontSize: 11.5, fontWeight: 500, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 14, color: '#111827', fontWeight: 500 }}>{value ?? '—'}</div>
    </div>
  );
}

export function ContactDetailPage() {
  const canRead = usePermission('contacts:read');
  const canWrite = usePermission('contacts:write');
  const canDelete = usePermission('contacts:delete');
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [editOpen, setEditOpen] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<'details' | 'documents' | 'activity'>('details');

  const { data: contact, isLoading, error, refetch } = useContact(id ?? '');
  const updateContact = useUpdateContact(id ?? '');
  const deleteContact = useDeleteContact();
  const { data: company } = useCompany(contact?.company_id ?? '');

  if (isLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 10, color: '#6b7280' }}>
        <Loader2 size={20} className="animate-spin" /> Loading contact...
      </div>
    );
  }

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Contacts. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ fontWeight: 600, color: '#374151' }}>Failed to load contact</div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
          <button className="crm-btn crm-btn-ghost" onClick={() => navigate('/contacts')}><ArrowLeft size={14} /> Back</button>
        </div>
      </div>
    );
  }

  const fullName = [contact.first_name, contact.last_name].filter(Boolean).join(' ');

  const handleUpdate = (data: ContactCreate) => {
    updateContact.mutate({ data: data as any, version: contact.version });
    setEditOpen(false);
  };

  const handleDelete = () => {
    deleteContact.mutate(id!, { onSuccess: () => navigate('/contacts') });
    setShowDeleteDialog(false);
  };

  return (
    <div>
      <div style={{ marginBottom: 20 }}>
        <Link to="/contacts" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13.5, color: '#6b7280', textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Contacts
        </Link>
      </div>

      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div className="crm-avatar" style={{ width: 48, height: 48, fontSize: 18, background: '#10b981', color: 'white' }}>
            {contact.first_name[0]}{contact.last_name?.[0] ?? ''}
          </div>
          <div>
            <h1 className="crm-page-title" style={{ marginBottom: 4 }}>{fullName}</h1>
            <div style={{ fontSize: 13, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 8 }}>
              {contact.job_title && <span>{contact.job_title}</span>}
              {contact.is_primary && (
                <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 8px', borderRadius: 10, background: '#ecfdf5', color: '#059669' }}>
                  Primary Contact
                </span>
              )}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {contact.phone && (
            <button className="crm-btn crm-btn-ghost" onClick={() => window.location.href = `tel:${contact.phone}`}>
              <Phone size={14} /> Call
            </button>
          )}
          {canWrite && (
            <button className="crm-btn crm-btn-ghost" onClick={() => setEditOpen(true)}>
              <Edit2 size={14} /> Edit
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
      </div>

      {activeTab === 'details' && (
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 24 }}>
          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Contact Information</div></div>
            <div className="crm-card-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <Field label="First Name" value={contact.first_name} />
                <Field label="Last Name" value={contact.last_name} />
                <Field label="Email" value={contact.email} />
                <Field label="Phone" value={contact.phone} />
                <Field label="Job Title" value={contact.job_title} />
                <Field label="Company" value={company?.name || '—'} />
              </div>
            </div>
          </div>

          <div className="crm-card">
            <div className="crm-card-header"><div className="crm-card-title">Quick Actions</div></div>
            <div className="crm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {contact.phone && (
                <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start', gap: 10 }}
                  onClick={() => window.location.href = `tel:${contact.phone}`}>
                  <Phone size={14} /> Call {contact.first_name}
                </button>
              )}
              {contact.email && (
                <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start', gap: 10 }}
                  onClick={() => window.location.href = `mailto:${contact.email}`}>
                  <Mail size={14} /> Send Email
                </button>
              )}
              {contact.company_id && (
                <button className="crm-btn crm-btn-ghost" style={{ justifyContent: 'flex-start', gap: 10 }}
                  onClick={() => navigate(`/companies/${contact.company_id}`)}>
                  <Building size={14} /> {company ? `View ${company.name}` : 'View Company'}
                </button>
              )}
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
            <DocumentsTab entityType="contact" entityId={id!} />
          </div>
        </div>
      )}

      {activeTab === 'activity' && (
        <div className="crm-card">
          <div className="crm-card-header">
            <div className="crm-card-title">Activity</div>
          </div>
          <div className="crm-card-body">
            <ActivityTimeline entityType="Contact" entityId={id!} />
          </div>
        </div>
      )}

      <ContactFormDrawer
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={{
          first_name: contact.first_name,
          last_name: contact.last_name ?? '',
          email: contact.email ?? '',
          phone: contact.phone ?? '',
          job_title: contact.job_title ?? '',
          company_id: contact.company_id ?? undefined,
          is_primary: contact.is_primary,
        }}
      />

      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDelete}
        title="Delete Contact"
        description={`Are you sure you want to delete contact "${fullName}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="error"
      />
    </div>
  );
}
