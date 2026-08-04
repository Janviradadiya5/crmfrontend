import { useState, useEffect } from 'react';
import { Download, Plus, Search, Link as LinkIcon, Phone, Mail, Filter, Loader2, AlertCircle, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useCompanies, useCreateCompany, useDeleteCompany } from '@/hooks/useCompanies';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { CompanyFormDrawer } from '@/components/modules/CompanyFormDrawer';
import { useNavigate } from 'react-router-dom';
import { useUsers } from '@/hooks/useUsers';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';

export function CompaniesPage() {
  const canRead = usePermission('companies:read');
  const canWrite = usePermission('companies:write');
  const canDelete = usePermission('companies:delete');
  const { currencySymbol } = useCurrency();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);

  const pageSize = 50;
  const navigate = useNavigate();

  // Fetch users for owner lookup
  const { data: usersData } = useUsers();
  const users = usersData?.data ?? [];

  const getUserById = (userId: string) => {
    return users.find(u => u.id === userId);
  };

  // Reset page when filters change
  useEffect(() => { setPage(1); }, [search, industryFilter]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(industryFilter ? { industry: industryFilter } : {}),
  };

  const { data: companiesData, isLoading, error, refetch } = useCompanies(queryParams);
  const createCompany = useCreateCompany();
  const deleteCompany = useDeleteCompany();

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(companies.map(c => c.id)));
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
      deleteCompany.mutate(id);
    });
    setSelectedIds(new Set());
    setShowBulkDeleteDialog(false);
  };


  const companies = companiesData?.data ?? [];
  const total = companiesData?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Companies. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12 }}>
        <AlertCircle size={32} color="#dc2626" />
        <div style={{ fontWeight: 600, color: '#374151' }}>Failed to load companies</div>
        <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
      </div>
    );
  }

  return (
    <div>
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Companies</h1>
          <p className="crm-page-subtitle">Manage and track your corporate accounts.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
              <Plus size={14} /> Add Company
            </button>
          )}
        </div>
      </div>

      <div className="crm-filter-row" style={{ marginTop: 24, marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 350 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            style={{ width: '100%', paddingLeft: 32 }}
            placeholder="Search companies..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="crm-filter-select" value={industryFilter} onChange={e => setIndustryFilter(e.target.value)}>
          <option value="">Industry: All</option>
          <option value="Technology">Technology</option>
          <option value="Finance">Finance</option>
          <option value="Healthcare">Healthcare</option>
          <option value="Retail">Retail</option>
          <option value="Manufacturing">Manufacturing</option>
          <option value="Education">Education</option>
          <option value="Other">Other</option>
        </select>
      </div>

      <div className="crm-table-wrap">
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
            <Loader2 size={18} className="animate-spin" /> Loading companies...
          </div>
        ) : companies.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
            <Building2Icon />
            <div style={{ fontWeight: 600, marginBottom: 8, marginTop: 12 }}>No companies found</div>
            <div style={{ fontSize: 13, marginBottom: 16 }}>{search ? 'Try adjusting your search.' : 'Add your first company to get started.'}</div>
            {!search && canWrite && <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}><Plus size={14} /> Add Company</button>}
          </div>
        ) : (
          <>
            <table className="crm-table">
              <thead>
                <tr>
                  <th style={{ width: 40 }}>
                    <input 
                      type="checkbox" 
                      className="crm-checkbox" 
                      checked={selectedIds.size === companies.length && companies.length > 0}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                    />
                  </th>
                  <th>COMPANY NAME</th>
                  <th>INDUSTRY</th>
                  <th>CONTACT</th>
                  <th>REVENUE</th>
                  <th>OWNER</th>
                </tr>
              </thead>
              <tbody>
                {companies.map(c => (
                  <tr key={c.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/companies/${c.id}`)}>
                    <td onClick={e => e.stopPropagation()}>
                      <input 
                        type="checkbox" 
                        className="crm-checkbox" 
                        checked={selectedIds.has(c.id)}
                        onChange={(e) => handleSelectOne(c.id, e.target.checked)}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div className="crm-avatar" style={{ width: 32, height: 32, fontSize: 11, background: 'white', border: '1px solid #e5e7eb', color: '#2563eb', fontWeight: 700 }}>
                          {c.name.substring(0, 3).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5, marginBottom: 2 }}>{c.name}</div>
                          {c.website && (
                            <div style={{ fontSize: 12, color: '#6b7280', display: 'flex', alignItems: 'center', gap: 4 }}>
                              <LinkIcon size={10} /> {c.website.replace(/^https?:\/\//, '')}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13, color: '#374151' }}>{c.industry ?? '—'}</td>
                    <td>
                      <div style={{ fontSize: 12, color: '#374151', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 3 }}>
                        <Mail size={11} color="#9ca3af" /> {c.email ?? '—'}
                      </div>
                      <div style={{ fontSize: 12, color: '#374151', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Phone size={11} color="#9ca3af" /> {c.phone ?? '—'}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>
                      {c.annual_revenue != null ? `${currencySymbol}${Number(c.annual_revenue).toLocaleString()}` : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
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
                  {selectedIds.size} company{selectedIds.size !== 1 ? 'ies' : ''} selected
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

            <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 13, color: '#6b7280' }}>
                Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="crm-pagination-btn" onClick={() => page > 1 && setPage(p => p - 1)} disabled={page === 1}>‹</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(n => (
                  <button key={n} className={`crm-pagination-btn ${n === page ? 'active' : ''}`} onClick={() => setPage(n)}>{n}</button>
                ))}
                {totalPages > 5 && <span style={{ padding: '0 4px', color: '#6b7280' }}>…</span>}
                <button className="crm-pagination-btn" onClick={() => page < totalPages && setPage(p => p + 1)} disabled={page >= totalPages}>›</button>
              </div>
            </div>
          </>
        )}
      </div>

      <CompanyFormDrawer isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />


      <Dialog isOpen={showBulkDeleteDialog} onClose={() => setShowBulkDeleteDialog(false)} title="Delete Companies">
        <div style={{ padding: '20px 0' }}>
          <p style={{ color: '#374151', marginBottom: 16 }}>
            Are you sure you want to delete {selectedIds.size} compan{selectedIds.size !== 1 ? 'ies' : 'y'}? This action cannot be undone.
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

function Building2Icon() {
  return <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5" style={{ margin: '0 auto', display: 'block' }}><path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"/><path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"/><path d="M10 6h4"/><path d="M10 10h4"/><path d="M10 14h4"/><path d="M10 18h4"/></svg>;
}
