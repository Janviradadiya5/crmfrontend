import { useState, useEffect } from 'react';
import { Plus, Search, Phone, Mail, MoreVertical, Loader2, AlertCircle, RefreshCw, Trash2, Edit2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useContacts, useDeleteContact } from '@/hooks/useContacts';
import { usePermission } from '@/hooks/usePermission';
import { ContactFormDrawer } from '@/components/modules/ContactFormDrawer';
import { useCreateContact } from '@/hooks/useContacts';
import { useCompanies } from '@/hooks/useCompanies';
import { contactsApi } from '@/api/contacts';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { toast } from 'sonner';
import type { ContactCreate, ContactResponse } from '@/types/contact';

export function ContactsPage() {
  const canRead = usePermission('contacts:read');
  const canWrite = usePermission('contacts:write');
  const canDelete = usePermission('contacts:delete');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState<ContactResponse | null>(null);
  const [deletingContact, setDeletingContact] = useState<ContactResponse | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const pageSize = 50;
  const navigate = useNavigate();

  const { data: companiesData } = useCompanies({ limit: 500 });
  const companies = companiesData?.data ?? [];

  useEffect(() => { setPage(1); }, [search]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { data: contactsData, isLoading, error, refetch } = useContacts(queryParams);
  const createContact = useCreateContact();
  const deleteContact = useDeleteContact();

  const contacts = contactsData?.data ?? [];
  const total = contactsData?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  const handleCreate = (data: ContactCreate) => {
    createContact.mutate(data, { onSuccess: () => setIsDrawerOpen(false) });
  };

  const handleUpdate = (data: ContactCreate) => {
    if (editingContact) {
      contactsApi.update(editingContact.id, data as any, editingContact.version)
        .then(() => {
          toast.success('Contact updated successfully');
          setEditingContact(null);
          setIsDrawerOpen(false);
          refetch();
        })
        .catch((error: any) => {
          if (error.response?.status === 409) {
            toast.error('Conflict: This record was changed by someone else. Please refresh.');
          } else {
            toast.error(error.response?.data?.message || 'Failed to update contact');
          }
        });
    }
  };

  const handleDelete = () => {
    if (deletingContact) {
      deleteContact.mutate(deletingContact.id, {
        onSuccess: () => {
          setDeletingContact(null);
          setOpenMenuId(null);
        }
      });
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(contacts.map(c => c.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSelected = new Set(selectedIds);
    if (checked) {
      newSelected.add(id);
    } else {
      newSelected.delete(id);
    }
    setSelectedIds(newSelected);
  };

  const handleBulkDelete = () => {
    selectedIds.forEach(id => {
      deleteContact.mutate(id);
    });
    setSelectedIds(new Set());
    setShowBulkDeleteDialog(false);
  };

  const getCompanyById = (companyId: string) => {
    return companies.find(c => c.id === companyId);
  };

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

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ fontWeight: 600, color: '#374151' }}>Failed to load contacts</div>
        <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header" style={{ marginBottom: 24 }}>
        <div>
          <h1 className="crm-page-title">Contacts</h1>
          <p className="crm-page-subtitle">Manage individuals associated with companies and deals.</p>
        </div>
        {canWrite && (
          <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
            <Plus size={14} /> Add Contact
          </button>
        )}
      </div>

      <div style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', overflow: 'hidden' }}>
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f9fafb' }}>
          <div style={{ position: 'relative', width: 300 }}>
            <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6b7280' }} />
            <input
              className="crm-filter-input"
              style={{ width: '100%', paddingLeft: 36 }}
              placeholder="Search contacts..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
            <Loader2 size={18} className="animate-spin" /> Loading contacts...
          </div>
        ) : contacts.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>No contacts found</div>
            <div style={{ fontSize: 13, marginBottom: 16 }}>{search ? 'Try adjusting your search.' : 'Add your first contact to get started.'}</div>
            {!search && canWrite && (
              <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
                <Plus size={14} /> Add Contact
              </button>
            )}
          </div>
        ) : (
          <>
            <table className="crm-table">
              <thead>
                <tr>
                  <th style={{ paddingLeft: 24, width: 40 }}>
                    <input 
                      type="checkbox" 
                      className="crm-checkbox" 
                      checked={selectedIds.size === contacts.length && contacts.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                    />
                  </th>
                  <th>CONTACT NAME</th>
                  <th>COMPANY & ROLE</th>
                  <th>CONTACT INFO</th>
                  <th>TYPE</th>
                  <th style={{ textAlign: 'right', paddingRight: 24 }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map(c => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/contacts/${c.id}`)}>
                    <td style={{ paddingLeft: 24 }} onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        className="crm-checkbox" 
                        checked={selectedIds.has(c.id)}
                        onChange={(e) => handleSelectOne(c.id, e.target.checked)}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="crm-avatar" style={{ width: 36, height: 36, background: '#10b981', color: 'white', fontSize: 13 }}>
                          {c.first_name[0]}{c.last_name?.[0] ?? ''}
                        </div>
                        <div style={{ fontSize: 13.5, fontWeight: 500, color: '#111827' }}>
                          {c.first_name} {c.last_name ?? ''}
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 13, color: '#2563eb', fontWeight: 500 }}>
                        {(() => {
                          const company = getCompanyById(c.company_id || '');
                          return company ? company.name : '—';
                        })()}
                      </div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{c.job_title ?? '—'}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, color: '#374151', marginBottom: 2 }}>
                        <Mail size={11} color="#9ca3af" /> {c.email ?? '—'}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 13, color: '#374151' }}>
                        <Phone size={11} color="#9ca3af" /> {c.phone ?? '—'}
                      </div>
                    </td>
                    <td>
                      <span style={{
                        background: c.is_primary ? '#ecfdf5' : '#f3f4f6',
                        color: c.is_primary ? '#059669' : '#6b7280',
                        padding: '2px 8px', borderRadius: 4, fontSize: 12, fontWeight: 500,
                      }}>
                        {c.is_primary ? 'Primary' : 'Secondary'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }} onClick={e => e.stopPropagation()}>
                      <div style={{ position: 'relative' }}>
                        <button
                          onClick={() => setOpenMenuId(openMenuId === c.id ? null : c.id)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4 }}
                        >
                          <MoreVertical size={16} color="#9ca3af" />
                        </button>
                        {openMenuId === c.id && (
                          <div style={{
                            position: 'absolute',
                            right: 0,
                            top: '100%',
                            marginTop: 4,
                            background: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: 6,
                            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                            zIndex: 10,
                            minWidth: 120,
                          }}>
                            {canWrite && (
                              <button
                                onClick={() => {
                                  setEditingContact(c);
                                  setIsDrawerOpen(true);
                                  setOpenMenuId(null);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  textAlign: 'left',
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  fontSize: 13,
                                }}
                              >
                                <Edit2 size={14} /> Edit
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => {
                                  setDeletingContact(c);
                                  setOpenMenuId(null);
                                }}
                                style={{
                                  width: '100%',
                                  padding: '8px 12px',
                                  textAlign: 'left',
                                  background: 'none',
                                  border: 'none',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  fontSize: 13,
                                  color: '#dc2626',
                                }}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selectedIds.size > 0 && canDelete && (
              <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f9fafb' }}>
                <div style={{ fontSize: 13, color: '#374151' }}>
                  {selectedIds.size} contact{selectedIds.size !== 1 ? 's' : ''} selected
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button 
                    className="crm-btn crm-btn-danger" 
                    style={{ fontSize: 13, padding: '6px 12px' }}
                    onClick={() => setShowBulkDeleteDialog(true)}
                  >
                    Delete Selected
                  </button>
                </div>
              </div>
            )}

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6b7280' }}>
                Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="crm-pagination-btn" onClick={() => page > 1 && setPage(p => p - 1)} disabled={page === 1}>Prev</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                  <button key={n} className={`crm-pagination-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
                ))}
                {totalPages > 5 && <span style={{ padding: '6px 4px', color: '#6b7280' }}>…</span>}
                <button className="crm-pagination-btn" onClick={() => page < totalPages && setPage(p => p + 1)} disabled={page >= totalPages}>Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      <ContactFormDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setEditingContact(null);
        }}
        onSubmit={editingContact ? handleUpdate : handleCreate}
        initialData={editingContact ? {
          first_name: editingContact.first_name,
          last_name: editingContact.last_name ?? '',
          email: editingContact.email ?? '',
          phone: editingContact.phone ?? '',
          job_title: editingContact.job_title ?? '',
          company_id: editingContact.company_id ?? undefined,
          is_primary: editingContact.is_primary,
        } : undefined}
      />

      <ConfirmDialog
        isOpen={!!deletingContact}
        onClose={() => setDeletingContact(null)}
        onConfirm={handleDelete}
        title="Delete Contact"
        description={`Are you sure you want to delete contact "${deletingContact?.first_name} ${deletingContact?.last_name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="error"
      />

      <ConfirmDialog
        isOpen={showBulkDeleteDialog}
        onClose={() => setShowBulkDeleteDialog(false)}
        onConfirm={handleBulkDelete}
        title="Delete Contacts"
        description={`Are you sure you want to delete ${selectedIds.size} contact${selectedIds.size !== 1 ? 's' : ''}? This action cannot be undone.`}
        confirmText="Delete"
        variant="error"
      />
    </div>
  );
}
