import { useState, useEffect } from 'react';
import { Download, Plus, Search, X, Trash2, Loader2, AlertCircle, RefreshCw, Upload } from 'lucide-react';
import { useCustomers, useDeleteCustomer } from '@/hooks/useCustomers';
import { usePermission } from '@/hooks/usePermission';
import { CustomerFormDrawer } from '@/components/modules/CustomerFormDrawer';
import { useNavigate } from 'react-router-dom';
import { useUsers } from '@/hooks/useUsers';
import { useTags } from '@/hooks/useTags';
import { useCompanies } from '@/hooks/useCompanies';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function CustomersPage() {
  const canRead = usePermission('customers:read');
  const canWrite = usePermission('customers:write');
  const canDelete = usePermission('customers:delete');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);
  const [tagSearch, setTagSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  const pageSize = 50;
  const navigate = useNavigate();

  const { data: usersData } = useUsers();
  const { data: tagsData } = useTags();
  const { data: companiesData } = useCompanies({ limit: 500 });

  const users = usersData?.data ?? [];
  const tags = tagsData?.data ?? [];
  const companies = companiesData?.data ?? [];

  useEffect(() => { setPage(1); }, [search, statusFilter, ownerFilter, selectedTagIds]);

  const { data: customersData, isLoading, error, refetch } = useCustomers({
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(ownerFilter ? { owner_id: ownerFilter } : {}),
    ...(selectedTagIds.length ? { tag_ids: selectedTagIds.join(',') } : {}),
  });

  const deleteCustomer = useDeleteCustomer();

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(customers.map(c => c.id)));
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
      deleteCustomer.mutate(id);
    });
    setSelectedIds(new Set());
    setShowBulkDeleteDialog(false);
  };


  const handleAddTag = (tagId: string) => {
    if (!selectedTagIds.includes(tagId)) {
      setSelectedTagIds([...selectedTagIds, tagId]);
    }
    setTagSearch('');
  };

  const handleRemoveTag = (tagId: string) => {
    setSelectedTagIds(selectedTagIds.filter(id => id !== tagId));
  };

  const getCompanyById = (companyId: string) => {
    return companies.find(c => c.id === companyId);
  };

  const getUserById = (userId: string) => {
    return users.find(u => u.id === userId);
  };

  const getTagById = (tagId: string) => {
    return tags.find(t => t.id === tagId);
  };

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ fontWeight: 600, color: '#374151' }}>Failed to load customers</div>
        <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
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

  const customers = customersData?.data || [];
  const total = customersData?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Customers</h1>
          <p className="crm-page-subtitle">Manage and track your active customer relationships.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsCreateOpen(true)}>
              <Plus size={14} /> New Customer
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', gap: 16, background: '#fff', padding: 16, borderRadius: 8, border: '1px solid #e5e7eb', marginTop: 24, marginBottom: 20 }}>
        <div style={{ flex: 1.5 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Search</div>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input 
              className="crm-filter-input" 
              style={{ width: '100%', paddingLeft: 32 }} 
              placeholder="Search customers..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Status</div>
          <select className="crm-filter-select" style={{ width: '100%' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Owner</div>
          <select className="crm-filter-select" style={{ width: '100%' }} value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)}>
            <option value="">All Owners</option>
            {users.map(u => (
              <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>
            ))}
          </select>
        </div>
        <div style={{ flex: 1.5 }}>
          <div style={{ fontSize: 12, fontWeight: 500, color: '#374151', marginBottom: 6 }}>Tags</div>
          <div className="crm-filter-input" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 6, padding: '4px 8px', flexWrap: 'wrap' }}>
            {selectedTagIds.map(tagId => {
              const tag = getTagById(tagId);
              return tag ? (
                <div key={tagId} style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: 4, fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
                  {tag.name} <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveTag(tagId)} />
                </div>
              ) : null;
            })}
            <input 
              placeholder="Add tag..." 
              style={{ border: 'none', background: 'transparent', outline: 'none', fontSize: 13, flex: 1, minWidth: 80 }} 
              value={tagSearch}
              onChange={e => setTagSearch(e.target.value)}
            />
          </div>
          {tagSearch && (
            <div style={{ position: 'absolute', zIndex: 10, background: 'white', border: '1px solid #e5e7eb', borderRadius: 4, marginTop: 4, maxHeight: 200, overflowY: 'auto', width: '100%' }}>
              {tags.filter(t => 
                !selectedTagIds.includes(t.id) && 
                t.name.toLowerCase().includes(tagSearch.toLowerCase())
              ).map(tag => (
                <div 
                  key={tag.id} 
                  style={{ padding: '8px 12px', cursor: 'pointer', fontSize: 13 }}
                  onClick={() => handleAddTag(tag.id)}
                  onMouseEnter={e => e.currentTarget.style.background = '#f3f4f6'}
                  onMouseLeave={e => e.currentTarget.style.background = 'white'}
                >
                  {tag.name}
                </div>
              ))}
              {tags.filter(t => 
                !selectedTagIds.includes(t.id) && 
                t.name.toLowerCase().includes(tagSearch.toLowerCase())
              ).length === 0 && (
                <div style={{ padding: '8px 12px', fontSize: 13, color: '#6b7280' }}>No matching tags</div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Table Box */}
      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr>
              <th style={{ width: 40, paddingRight: 0 }}>
                <input 
                  type="checkbox" 
                  style={{ borderRadius: 4, border: '1px solid #d1d5db' }} 
                  checked={selectedIds.size === customers.length && customers.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th>NAME</th>
              <th>CONTACT INFO</th>
              <th>COMPANY & ROLE</th>
              <th>TAGS</th>
              <th>STATUS</th>
              <th>OWNER</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/customers/${c.id}`)}>
                <td style={{ paddingRight: 0 }} onClick={e => e.stopPropagation()}>
                  <input 
                    type="checkbox" 
                    style={{ borderRadius: 4, border: '1px solid #d1d5db' }} 
                    checked={selectedIds.has(c.id)}
                    onChange={(e) => handleSelectOne(c.id, e.target.checked)}
                  />
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="crm-avatar" style={{ width: 32, height: 32, fontSize: 13, background: '#10b981', color: 'white' }}>
                      {c.first_name[0]}{c.last_name?.[0] || ''}
                    </div>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>{c.first_name} {c.last_name || ''}</div>
                  </div>
                </td>
                <td>
                  <div style={{ fontSize: 13, color: '#374151', marginBottom: 2 }}>{c.email || '—'}</div>
                  <div style={{ fontSize: 13, color: '#6b7280' }}>{c.phone || '—'}</div>
                </td>
                <td>
                  <div style={{ fontWeight: 500, color: '#111827', fontSize: 13, marginBottom: 2 }}>
                    {(() => {
                      const company = getCompanyById(c.company_id || '');
                      return company ? company.name : '—';
                    })()}
                  </div>
                  <div style={{ fontSize: 13, color: '#6b7280' }}>{c.job_title || '—'}</div>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {c.tags.map((t) => (
                      <span key={t.id} style={{ fontSize: 11, fontWeight: 500, padding: '3px 8px', borderRadius: 4, background: '#f3f4f6', color: '#374151' }}>
                        {t.name}
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                    background: c.status === 'Active' ? '#eff6ff' : '#f3f4f6',
                    color: c.status === 'Active' ? '#2563eb' : '#6b7280'
                  }}>
                    {c.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10, background: '#93c5fd', color: 'white' }}>
                      {(() => {
                        const owner = getUserById(c.owner_id || '');
                        const a = owner?.first_name?.[0] ?? '';
                        const b = owner?.last_name?.[0] ?? '';
                        return owner ? `${a}${b}` || '?' : '?';
                      })()}
                    </div>
                    <span style={{ fontSize: 13, color: '#374151' }}>
                      {(() => {
                        const owner = getUserById(c.owner_id || '');
                        const name = owner ? `${owner.first_name ?? ''} ${owner.last_name ?? ''}`.trim() : '';
                        return name || '—';
                      })()}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {selectedIds.size > 0 && canDelete && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f9fafb' }}>
            <div style={{ fontSize: 13, color: '#374151' }}>
              {selectedIds.size} customer{selectedIds.size !== 1 ? 's' : ''} selected
            </div>
            <div style={{ display: 'flex', gap: 8 }}>

              <button 
                className="crm-btn crm-btn-danger" 
                style={{ fontSize: 13, padding: '6px 12px' }}
                onClick={() => setShowBulkDeleteDialog(true)}
              >
                <Trash2 size={14} /> Delete Selected
              </button>
            </div>
          </div>
        )}
        
        {/* Pagination footer */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: '#6b7280' }}>Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} entries</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button 
              className="crm-btn crm-btn-ghost" 
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 12px', color: page === 1 ? '#9ca3af' : '#374151', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              onClick={() => page > 1 && setPage(page - 1)}
              disabled={page === 1}
            >Prev</button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              const pageNum = i + 1;
              return (
                <button
                  key={pageNum}
                  className="crm-btn crm-btn-ghost"
                  style={{
                    background: pageNum === page ? '#2563eb' : 'white',
                    border: pageNum === page ? '1px solid #2563eb' : '1px solid #e5e7eb',
                    padding: '6px 12px',
                    color: pageNum === page ? 'white' : '#374151',
                    fontWeight: pageNum === page ? 600 : 400
                  }}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            {totalPages > 5 && <span style={{ padding: '6px 4px', color: '#6b7280' }}>...</span>}
            <button 
              className="crm-btn crm-btn-ghost" 
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 12px', color: page >= totalPages ? '#9ca3af' : '#374151', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
              onClick={() => page < totalPages && setPage(page + 1)}
              disabled={page >= totalPages}
            >Next</button>
          </div>
        </div>
      </div>

      <CustomerFormDrawer isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} mode="create" />


      <Dialog isOpen={showBulkDeleteDialog} onClose={() => setShowBulkDeleteDialog(false)} title="Delete Customers">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete {selectedIds.size} customer{selectedIds.size !== 1 ? 's' : ''}? This action cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowBulkDeleteDialog(false)}>Cancel</Button>
            <Button variant="secondary" className="bg-red-600 text-white hover:bg-red-700" onClick={handleBulkDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
