import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Download, Filter, Calendar, GitMerge, X, LayoutGrid, List, Upload, MoreVertical, RefreshCw, User, Trash2 } from 'lucide-react';
import { useLeads, useMergeLeads, useUpdateLead, useDeleteLead } from '@/hooks/useLeads';
import { useUsers } from '@/hooks/useUsers';
import { usePermission } from '@/hooks/usePermission';
import { LeadFormDrawer } from '@/components/modules/LeadFormDrawer';
import { MergeLeadsDialog } from '@/components/modules/MergeLeadsDialog';
import { BulkActionsModal } from '@/components/modules/BulkActionsModal';
import { AdvancedSearchModal } from '@/components/modules/AdvancedSearchModal';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';

import { importsApi } from '@/api/imports';
import { leadsApi } from '@/api/leads';
import type { LeadCreate } from '@/types/lead';
import { useCreateLead } from '@/hooks/useLeads';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';


const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    New: 'crm-badge crm-badge-new',
    Contacted: 'crm-badge crm-badge-contacted',
    Qualified: 'crm-badge crm-badge-qualified',
    Lost: 'crm-badge crm-badge-lost',
  };
  return map[status] ?? 'crm-badge crm-badge-draft';
};

const LEAD_STAGES = ['New', 'Contacted', 'Qualified', 'Lost'];

export function LeadsPage() {
  const canRead = usePermission('leads:read');
  const canWrite = usePermission('leads:write');
  const canDelete = usePermission('leads:delete');
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [dateField, setDateField] = useState<'created_at' | 'converted_at'>('created_at');
  
  // No default date filter — show all records by default
  const [dateRange, setDateRange] = useState<{ start_date?: string; end_date?: string; preset: string }>({ preset: 'all' });
  const [selectedLeads, setSelectedLeads] = useState<Set<string>>(new Set());
  const [showMergeModal, setShowMergeModal] = useState(false);
  const [sourceLeadId, setSourceLeadId] = useState('');
  const [targetLeadId, setTargetLeadId] = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [localLeads, setLocalLeads] = useState<any[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showRowMenu, setShowRowMenu] = useState<string | null>(null);
  const [quickAssignLeadId, setQuickAssignLeadId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { data: usersData } = useUsers();

  const [advancedFilters, setAdvancedFilters] = useState<any[]>([]);

  // Params re-derived each render (no stale closure issues)
  const queryParams: any = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(sourceFilter ? { source: sourceFilter } : {}),
    ...(dateRange.start_date ? { start_date: dateRange.start_date } : {}),
    ...(dateRange.end_date ? { end_date: dateRange.end_date } : {}),
    ...(dateRange.start_date || dateRange.end_date ? { date_field: dateField } : {}),
  };

  advancedFilters.forEach((filter) => {
    queryParams[filter.field] = filter.value;
  });

  const { data: leadsData, isLoading } = useLeads(queryParams);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const createLead = useCreateLead();
  const mergeLeads = useMergeLeads();
  const deleteLead = useDeleteLead();

  const leads = leadsData?.data ?? [];
  const total = leadsData?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [search, statusFilter, sourceFilter, dateRange, advancedFilters]);

  // Handle auto-open drawer from URL param
  useEffect(() => {
    if (searchParams.get('new') === 'true') setIsDrawerOpen(true);
  }, [searchParams]);

  // Sync local leads for Kanban - use leads data directly
  useEffect(() => {
    if (leadsData?.data) {
      setLocalLeads(leadsData.data);
    }
  }, [leadsData?.data]);

  const handleCreate = (data: LeadCreate) => {
    createLead.mutate(data, { 
      onSuccess: () => {
        setIsDrawerOpen(false);
      },
      onError: (error: any) => {
        toast.error(error.response?.data?.message || 'Failed to create lead');
      }
    });
  };

  const handleSelectLead = (leadId: string) => {
    setSelectedLeads(prev => {
      const newSet = new Set(prev);
      if (newSet.has(leadId)) {
        newSet.delete(leadId);
      } else {
        newSet.add(leadId);
      }
      return newSet;
    });
  };

  const handleSelectAll = () => {
    if (selectedLeads.size === leads.length && leads.length > 0) {
      setSelectedLeads(new Set());
    } else {
      setSelectedLeads(new Set(leads.map((l: any) => l.id)));
    }
  };

  const handleMerge = () => {
    if (selectedLeads.size !== 2) {
      toast.error('Please select exactly 2 leads to merge');
      return;
    }
    const [id1, id2] = Array.from(selectedLeads);
    setSourceLeadId(id1);
    setTargetLeadId(id2);
    setShowMergeModal(true);
  };

  const handleConfirmMerge = () => {
    if (!sourceLeadId || !targetLeadId) return;
    mergeLeads.mutate({ sourceLeadId, targetLeadId }, {
      onSuccess: () => {
        setShowMergeModal(false);
        setSelectedLeads(new Set());
        setSourceLeadId('');
        setTargetLeadId('');
      },
    });
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
    setDraggedId(id);
  };

  const handleDrop = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    
    const lead = localLeads.find(l => l.id === id);
    if (!lead || lead.status === status) { setDraggedId(null); return; }

    // Optimistic update for both localLeads and main leads
    setLocalLeads(prev => prev.map(l => l.id === id ? { ...l, status } : l));
    
    // Use the leads API directly with the correct lead ID
    leadsApi.update(id, { status: status as any }, lead.version)
      .then(() => {
        toast.success(`Lead moved to ${status}`);
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        queryClient.invalidateQueries({ queryKey: ['lead', id] });
      })
      .catch((error: any) => {
        setLocalLeads(prev => prev.map(l => l.id === id ? { ...l, status: lead.status } : l));
        toast.error(error.response?.data?.message || 'Failed to move lead');
      });
    setDraggedId(null);
  };

  const handleBulkAction = async (action: string, params?: any) => {
    if (action === 'delete') {
      const ids = Array.from(selectedLeads);
      try {
        await importsApi.bulkAction('leads', 'delete', ids);
        toast.success(`Deleted ${ids.length} leads`);
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        setSelectedLeads(new Set());
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to delete leads');
      }
    } else if (action === 'assign' && params?.userId) {
      const ids = Array.from(selectedLeads);
      try {
        await importsApi.bulkAction('leads', 'assign', ids, params.userId);
        toast.success(`Assigned ${ids.length} leads to user`);
        queryClient.invalidateQueries({ queryKey: ['leads'] });
        setSelectedLeads(new Set());
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to assign leads');
      }
    }
  };


  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['leads'] });
    toast.success('Leads refreshed');
  };

  const handleQuickAssign = (leadId: string, userId: string) => {
    importsApi.bulkAction('leads', 'assign', [leadId], userId)
      .then(() => {
        toast.success('Lead assigned successfully');
        queryClient.invalidateQueries({ queryKey: ['leads'] });
      })
      .catch(() => toast.error('Failed to assign lead'));
  };

  const handleQuickDelete = (leadId: string) => {
    deleteLead.mutate(leadId, {
      onSuccess: () => {
        toast.success('Lead deleted successfully');
        queryClient.invalidateQueries({ queryKey: ['leads'] });
      },
    });
  };

  const handleAdvancedSearch = (filters: any[]) => {
    setAdvancedFilters(filters);
    setShowAdvancedSearch(false);
    if (filters.length > 0) {
      toast.success(`Applied ${filters.length} filter(s)`);
    } else {
      toast.success('Cleared advanced filters');
    }
  };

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

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Leads</h1>
          <p className="crm-page-subtitle">Manage and track prospective customers.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button
            className="crm-btn crm-btn-ghost"
            onClick={handleRefresh}
            style={{ padding: '8px 10px' }}
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
          <button
            className={`crm-btn ${viewMode === 'table' ? 'crm-btn-primary' : 'crm-btn-ghost'}`}
            onClick={() => setViewMode('table')}
            style={{ padding: '8px 10px' }}
            title="Table View"
          >
            <List size={14} />
          </button>
          <button
            className={`crm-btn ${viewMode === 'kanban' ? 'crm-btn-primary' : 'crm-btn-ghost'}`}
            onClick={() => setViewMode('kanban')}
            style={{ padding: '8px 10px' }}
            title="Kanban View"
          >
            <LayoutGrid size={14} />
          </button>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)} title="Add New Lead">
              <Plus size={14} />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="crm-filter-row">
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            placeholder="Search leads..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ position: 'relative' }}>
          <select
            className="crm-filter-select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">Status ▾</option>
            <option value="New">New</option>
            <option value="Contacted">Contacted</option>
            <option value="Qualified">Qualified</option>
            <option value="Lost">Lost</option>
          </select>
        </div>
        <div style={{ position: 'relative' }}>
          <select
            className="crm-filter-select"
            value={sourceFilter}
            onChange={e => setSourceFilter(e.target.value)}
          >
            <option value="">Source ▾</option>
            <option value="Website">Website</option>
            <option value="Referral">Referral</option>
            <option value="Ads">Ads</option>
            <option value="Cold Call">Cold Call</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <select className="crm-filter-select" value={dateField} onChange={(e) => setDateField(e.target.value as any)}>
          <option value="created_at">Created Date</option>
          <option value="converted_at">Converted Date</option>
        </select>
        <DateRangeFilter value={dateRange} onChange={setDateRange} />
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          {selectedLeads.size > 0 && canWrite && (
            <>
              <button
                className="crm-btn crm-btn-primary"
                style={{ padding: '8px 12px', fontSize: 12 }}
                onClick={handleMerge}
                disabled={selectedLeads.size !== 2}
              >
                <GitMerge size={13} /> Merge ({selectedLeads.size})
              </button>
              <button
                className="crm-btn crm-btn-ghost"
                style={{ padding: '8px 12px', fontSize: 12 }}
                onClick={() => setShowBulkActions(true)}
              >
                Bulk Actions ({selectedLeads.size})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {viewMode === 'table' ? (
        <div className="crm-table-wrap">
          {isLoading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>Loading leads...</div>
          ) : (
            <>
              <table className="crm-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}><input type="checkbox" className="crm-checkbox" checked={selectedLeads.size === leads.length && leads.length > 0} onChange={handleSelectAll} /></th>
                    <th>NAME</th>
                    <th>COMPANY</th>
                    <th>CONTACT</th>
                    <th>STATUS</th>
                    <th>SCORE</th>
                    <th>OWNER</th>
                    <th style={{ width: 40 }}></th>
                  </tr>
                </thead>
                <tbody>
                  {leads.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                        <div style={{ marginBottom: 12 }}>
                          <User size={48} style={{ color: '#d1d5db', margin: '0 auto' }} />
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 4 }}>No leads found</div>
                        <div style={{ fontSize: 13, color: '#9ca3af', marginBottom: 16 }}>Add your first lead or adjust your filters</div>
                        {canWrite && (
                          <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
                            <Plus size={14} /> Add Your First Lead
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : leads.map((lead: any) => (
                    <tr 
                      key={lead.id} 
                      onClick={() => navigate(`/leads/${lead.id}`)} 
                      style={{ 
                        background: selectedLeads.has(lead.id) ? '#eff6ff' : undefined,
                        cursor: 'pointer'
                      }}
                    >
                      <td onClick={e => e.stopPropagation()}>
                        <input type="checkbox" className="crm-checkbox" checked={selectedLeads.has(lead.id)} onChange={() => handleSelectLead(lead.id)} />
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: '#111827', fontSize: 13.5 }}>
                          {lead.first_name} {lead.last_name}
                        </div>
                        <div style={{ fontSize: 11.5, color: '#9ca3af', marginTop: 1 }}>
                          {lead.source && <span style={{ marginRight: 8 }}>{lead.source}</span>}
                          Added {lead.created_at ? new Date(lead.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                        </div>
                      </td>
                      <td style={{ color: '#374151' }}>{lead.company_name || '—'}</td>
                      <td>
                        <div style={{ fontSize: 13, color: '#374151' }}>{lead.email || '—'}</div>
                        <div style={{ fontSize: 12, color: '#9ca3af' }}>{lead.phone || ''}</div>
                      </td>
                      <td>
                        <span className={statusBadge(lead.status)}>{lead.status}</span>
                      </td>
                      <td>
                        {lead.score !== undefined && lead.score !== null ? (
                          <span className={lead.score >= 70 ? 'crm-score-up' : lead.score >= 40 ? 'crm-score-neutral' : 'crm-score-down'}>
                            {lead.score >= 70 ? '↑' : lead.score >= 40 ? '—' : '↓'} {lead.score}
                          </span>
                        ) : (
                          <span style={{ color: '#9ca3af' }}>—</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="crm-avatar" style={{ width: 26, height: 26, fontSize: 11 }}>
                            {lead.owner_name?.charAt(0) ?? 'A'}
                          </div>
                          <span style={{ fontSize: 13, color: '#374151' }}>{lead.owner_name ?? 'Unassigned'}</span>
                        </div>
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ position: 'relative' }}>
                          <button
                            className="crm-btn crm-btn-ghost"
                            style={{ padding: '4px 8px' }}
                            onClick={() => setShowRowMenu(showRowMenu === lead.id ? null : lead.id)}
                          >
                            <MoreVertical size={14} />
                          </button>
                          {showRowMenu === lead.id && (
                            <div style={{
                              position: 'absolute',
                              right: 0,
                              top: '100%',
                              background: 'white',
                              border: '1px solid #e5e7eb',
                              borderRadius: 8,
                              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                              zIndex: 100,
                              minWidth: 150,
                              padding: 4,
                            }}>
                              <button
                                className="crm-btn crm-btn-ghost"
                                style={{ 
                                  width: '100%', 
                                  justifyContent: 'flex-start', 
                                  padding: '8px 12px',
                                  fontSize: 13
                                }}
                                onClick={() => {
                                  setShowRowMenu(null);
                                  navigate(`/leads/${lead.id}`);
                                }}
                              >
                                View Details
                              </button>
                              {canWrite && (
                                <button
                                  className="crm-btn crm-btn-ghost"
                                  style={{ 
                                    width: '100%', 
                                    justifyContent: 'flex-start', 
                                    padding: '8px 12px',
                                    fontSize: 13
                                  }}
                                  onClick={() => {
                                    setQuickAssignLeadId(lead.id);
                                  }}
                                >
                                  <User size={14} style={{ marginRight: 8 }} /> Assign
                                </button>
                              )}
                              {quickAssignLeadId === lead.id && canWrite && (
                                <div style={{ padding: '8px 12px', borderTop: '1px solid #e5e7eb' }}>
                                  <select
                                    className="crm-filter-select"
                                    style={{ width: '100%', fontSize: 12, padding: '4px 8px', height: 28 }}
                                    onChange={(e) => {
                                      if (e.target.value) {
                                        handleQuickAssign(lead.id, e.target.value);
                                        setQuickAssignLeadId(null);
                                        setShowRowMenu(null);
                                      }
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <option value="">Select User...</option>
                                    {usersData?.data?.map((u: any) => (
                                      <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>
                                    ))}
                                  </select>
                                </div>
                              )}
                              {canDelete && (
                                <button
                                  className="crm-btn crm-btn-ghost"
                                  style={{ 
                                    width: '100%', 
                                    justifyContent: 'flex-start', 
                                    padding: '8px 12px',
                                    fontSize: 13,
                                    color: '#dc2626'
                                  }}
                                  onClick={() => {
                                    setShowRowMenu(null);
                                    handleQuickDelete(lead.id);
                                  }}
                                >
                                  <Trash2 size={14} style={{ marginRight: 8 }} /> Delete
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
              <div className="crm-pagination">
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
            </>
          )}
        </div>
      ) : (
        <div className="crm-kanban">
          {LEAD_STAGES.map(stage => {
            const stageLeads = localLeads.filter(l => l.status === stage);
            return (
              <div
                key={stage}
                className="crm-kanban-col"
                onDragOver={e => e.preventDefault()}
                onDrop={e => handleDrop(e, stage)}
              >
                <div className="crm-kanban-col-header">
                  <div>
                    <div className="crm-kanban-col-title">{stage}</div>
                    <div className="crm-kanban-col-amount">
                      {stageLeads.length} leads
                    </div>
                  </div>
                  <div className="crm-kanban-col-count">{stageLeads.length}</div>
                </div>
                <div className="crm-kanban-body">
                  {stageLeads.map(lead => (
                    <div
                      key={lead.id}
                      className="crm-kanban-card"
                      draggable
                      onDragStart={(e) => handleDragStart(e, lead.id)}
                      onClick={() => navigate(`/leads/${lead.id}`)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div className="crm-kanban-card-title">
                          {lead.first_name} {lead.last_name}
                        </div>
                      </div>
                      <div className="crm-kanban-card-company">{lead.company_name || '—'}</div>
                      <div className="crm-kanban-card-amount">
                        {lead.email || '—'}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                        <div className="crm-kanban-card-meta">
                          Score: {lead.score ?? 0}
                        </div>
                        <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>
                          {lead.owner_name?.charAt(0) ?? 'A'}
                        </div>
                      </div>
                    </div>
                  ))}
                  {stageLeads.length === 0 && (
                    <div className="crm-kanban-drop-zone">
                      Drop card here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LeadFormDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSubmit={(data: any) => handleCreate(data as LeadCreate)}
      />

      <BulkActionsModal
        isOpen={showBulkActions}
        onClose={() => setShowBulkActions(false)}
        selectedCount={selectedLeads.size}
        onAction={handleBulkAction}
        entityType="leads"
      />

      <AdvancedSearchModal
        isOpen={showAdvancedSearch}
        onClose={() => setShowAdvancedSearch(false)}
        onApply={handleAdvancedSearch}
        entityType="leads"
      />

      <MergeLeadsDialog
        isOpen={showMergeModal}
        onClose={() => {
          setShowMergeModal(false);
          setSelectedLeads(new Set());
          setSourceLeadId('');
          setTargetLeadId('');
        }}
        sourceLeadId={sourceLeadId}
        targetLeadId={targetLeadId}
      />

    </div>
  );
}
