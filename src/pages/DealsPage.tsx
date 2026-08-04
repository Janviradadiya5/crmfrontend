import { useState, useEffect } from 'react';
import { Plus, Search, LayoutGrid, List, MoreVertical, RotateCcw, Clock, Edit2, Trash2, CheckCircle, XCircle, TrendingUp, DollarSign, Target } from 'lucide-react';
import { useDeals, useCreateDeal, useDeleteDeal } from '@/hooks/useDeals';
import { useCustomers } from '@/hooks/useCustomers';
import { useUsers } from '@/hooks/useUsers';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import type { DealResponse, DealStage } from '@/types/deal';
import { useNavigate } from 'react-router-dom';
import { DealFormDrawer } from '@/components/modules/DealFormDrawer';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { toast } from 'sonner';

const STAGES: { id: DealStage; label: string; color: string; bg: string }[] = [
  { id: 'New',         label: 'New',         color: '#6b7280', bg: '#f3f4f6' },
  { id: 'Contacted',   label: 'Contacted',   color: '#2563eb', bg: '#eff6ff' },
  { id: 'Qualified',   label: 'Qualified',   color: '#7c3aed', bg: '#f5f3ff' },
  { id: 'Proposal',    label: 'Proposal',    color: '#d97706', bg: '#fef3c7' },
  { id: 'Negotiation', label: 'Negotiation', color: '#ea580c', bg: '#fff7ed' },
  { id: 'Won',         label: 'Won',         color: '#059669', bg: '#ecfdf5' },
  { id: 'Lost',        label: 'Lost',        color: '#dc2626', bg: '#fef2f2' },
];

function stageTotal(deals: DealResponse[], stage: DealStage) {
  return deals.filter(d => d.stage === stage).reduce((s, d) => s + (d.amount ?? 0), 0);
}

function isDealRotting(deal: DealResponse) {
  if (!deal.stage_changed_at || deal.stage === 'Won' || deal.stage === 'Lost') return null;
  const days = Math.floor((Date.now() - new Date(deal.stage_changed_at).getTime()) / 86400000);
  return { isRotting: days > 14, days };
}

export function DealsPage() {
  const canRead = usePermission('deals:read');
  const canWrite = usePermission('deals:write');
  const canDelete = usePermission('deals:delete');
  const { currencySymbol } = useCurrency();
  const [localDeals, setLocalDeals] = useState<DealResponse[]>([]);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [isDealFormOpen, setIsDealFormOpen] = useState(false);
  const [editingDeal, setEditingDeal] = useState<DealResponse | null>(null);
  const [deletingDeal, setDeletingDeal] = useState<DealResponse | null>(null);
  const [markingWonDeal, setMarkingWonDeal] = useState<DealResponse | null>(null);
  const [markingLostDeal, setMarkingLostDeal] = useState<DealResponse | null>(null);
  const [lostReason, setLostReason] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const navigate = useNavigate();
  const createDeal = useCreateDeal();
  const deleteDeal = useDeleteDeal();

  const { data: customersData } = useCustomers({ limit: 200 });
  const { data: usersData } = useUsers();

  const queryParams = {
    limit: viewMode === 'kanban' ? 200 : pageSize,
    skip: viewMode === 'list' ? (page - 1) * pageSize : 0,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(stageFilter ? { stage: stageFilter } : {}),
    ...(ownerFilter ? { owner_id: ownerFilter } : {}),
  };
  const { data: dealsData, isLoading } = useDeals(queryParams);

  useEffect(() => { if (dealsData?.data) setLocalDeals(dealsData.data); }, [dealsData]);
  useEffect(() => { setPage(1); }, [search, stageFilter, ownerFilter, viewMode]);

  const getCustomer = (id?: string | null) => customersData?.data?.find((c: any) => c.id === id);
  const getUser     = (id?: string | null) => usersData?.data?.find((u: any) => u.id === id);

  const totalDeals    = dealsData?.meta?.total ?? localDeals.length;
  const totalValue    = localDeals.reduce((s, d) => s + (d.amount ?? 0), 0);
  const wonDeals      = localDeals.filter(d => d.stage === 'Won');
  const wonValue      = wonDeals.reduce((s, d) => s + (d.amount ?? 0), 0);
  const activeDeals   = localDeals.filter(d => d.stage !== 'Won' && d.stage !== 'Lost');
  const totalPages    = Math.ceil(totalDeals / pageSize);

  const handleDragStart = (id: string) => setDraggedId(id);

  const handleDrop = (stage: DealStage) => {
    if (!draggedId) return;
    const deal = localDeals.find(d => d.id === draggedId);
    if (!deal || deal.stage === stage) { setDraggedId(null); return; }
    setLocalDeals(prev => prev.map(d => d.id === draggedId ? { ...d, stage } : d));
    import('@/api/deals').then(({ dealsApi }) => {
      dealsApi.update(draggedId, { stage }, deal.version).catch(() => {
        setLocalDeals(prev => prev.map(d => d.id === draggedId ? { ...d, stage: deal.stage } : d));
        toast.error('Failed to move deal');
      });
    });
    setDraggedId(null);
  };

  const handleReopenDeal = (deal: DealResponse) => {
    setLocalDeals(prev => prev.map(d => d.id === deal.id ? { ...d, stage: 'Negotiation' } : d));
    import('@/api/deals').then(({ dealsApi }) => {
      dealsApi.update(deal.id, { stage: 'Negotiation' }, deal.version)
        .then(() => toast.success('Deal reopened'))
        .catch(() => { setLocalDeals(prev => prev.map(d => d.id === deal.id ? { ...d, stage: deal.stage } : d)); toast.error('Failed'); });
    });
  };

  const handleDelete = () => {
    if (!deletingDeal) return;
    deleteDeal.mutate(deletingDeal.id, { onSuccess: () => { setLocalDeals(prev => prev.filter(d => d.id !== deletingDeal.id)); setDeletingDeal(null); } });
  };

  const updateDealStage = (deal: DealResponse, stage: DealStage, extra?: object) => {
    import('@/api/deals').then(({ dealsApi }) => {
      dealsApi.update(deal.id, { stage, ...extra } as any, deal.version)
        .then(() => { setLocalDeals(prev => prev.map(d => d.id === deal.id ? { ...d, stage } : d)); toast.success(`Deal marked as ${stage}`); })
        .catch(() => toast.error(`Failed to mark as ${stage}`));
    });
  };

  const stageBadge = (stage: DealStage) => {
    const s = STAGES.find(x => x.id === stage) ?? STAGES[0];
    return <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 10, background: s.bg, color: s.color }}>{s.label}</span>;
  };

  if (isLoading && localDeals.length === 0) return <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>Loading deals…</div>;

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

  return (
    <div>
      {/* ── Header ────────────────────────────────────────────────── */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Deals</h1>
          <p className="crm-page-subtitle">Manage and track your sales pipeline.</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className={`crm-btn ${viewMode === 'kanban' ? 'crm-btn-primary' : 'crm-btn-ghost'}`} onClick={() => setViewMode('kanban')} title="Kanban view" style={{ padding: '8px 10px' }}><LayoutGrid size={14} /></button>
          <button className={`crm-btn ${viewMode === 'list' ? 'crm-btn-primary' : 'crm-btn-ghost'}`} onClick={() => setViewMode('list')} title="List view" style={{ padding: '8px 10px' }}><List size={14} /></button>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsDealFormOpen(true)}><Plus size={14} /> New Deal</button>
          )}
        </div>
      </div>

      {/* ── Stat cards ──────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Total Deals',    value: totalDeals,                                                    icon: <Target size={18} color="#2563eb" />,    accent: '#eff6ff' },
          { label: 'Active Deals',   value: activeDeals.length,                                            icon: <TrendingUp size={18} color="#7c3aed" />, accent: '#f5f3ff' },
          { label: 'Pipeline Value', value: `${currencySymbol}${totalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, icon: <DollarSign size={18} color="#d97706" />, accent: '#fef3c7' },
          { label: 'Won Value',      value: `${currencySymbol}${wonValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`,   icon: <CheckCircle size={18} color="#059669" />, accent: '#ecfdf5' },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 12, border: '1px solid #e5e7eb', padding: '16px 20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{card.label}</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: card.accent, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{card.icon}</div>
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#111827' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* ── Filters (both views) ────────────────────────────────── */}
      <div className="crm-filter-row" style={{ marginBottom: 20 }}>
        <div style={{ position: 'relative' }}>
          <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input className="crm-filter-input" placeholder="Search deals…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 32 }} />
        </div>
        {viewMode === 'list' && (
          <select className="crm-filter-select" value={stageFilter} onChange={e => setStageFilter(e.target.value)}>
            <option value="">All Stages</option>
            {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        )}
        <select className="crm-filter-select" value={ownerFilter} onChange={e => setOwnerFilter(e.target.value)}>
          <option value="">All Owners</option>
          {usersData?.data?.map((u: any) => <option key={u.id} value={u.id}>{u.first_name} {u.last_name}</option>)}
        </select>
      </div>

      {/* ── LIST VIEW ───────────────────────────────────────────── */}
      {viewMode === 'list' && (
        <div className="crm-table-wrap">
          <table className="crm-table">
            <thead>
              <tr>
                <th>DEAL NAME</th>
                <th>CUSTOMER</th>
                <th>STAGE</th>
                <th style={{ textAlign: 'right' }}>AMOUNT</th>
                <th>PROBABILITY</th>
                <th>CLOSE DATE</th>
                <th>OWNER</th>
                <th style={{ width: 40 }}></th>
              </tr>
            </thead>
            <tbody>
              {localDeals.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>No deals found. Adjust your filters or create a new deal.</td></tr>
              ) : localDeals.map(deal => {
                const customer = getCustomer(deal.customer_id);
                const owner    = getUser(deal.owner_id);
                const rotting  = isDealRotting(deal);
                return (
                  <tr key={deal.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/deals/${deal.id}`)}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {rotting?.isRotting && <span title={`No update in ${rotting.days} days`}><Clock size={13} color="#dc2626" /></span>}
                        <div>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{deal.name}</div>
                          <div style={{ fontSize: 11, color: '#9ca3af' }}>Created {deal.created_at ? new Date(deal.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontSize: 13, color: '#374151' }}>{customer ? `${customer.first_name} ${customer.last_name ?? ''}` : '—'}</td>
                    <td>{stageBadge(deal.stage)}</td>
                    <td style={{ textAlign: 'right', fontWeight: 600, color: '#111827', fontSize: 13 }}>
                      {deal.amount ? `${currencySymbol}${Number(deal.amount).toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—'}
                    </td>
                    <td>
                      {deal.probability != null ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ flex: 1, height: 5, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ width: `${deal.probability}%`, height: '100%', background: '#7c3aed', borderRadius: 3 }} />
                          </div>
                          <span style={{ fontSize: 12, color: '#6b7280', flexShrink: 0 }}>{deal.probability}%</span>
                        </div>
                      ) : '—'}
                    </td>
                    <td style={{ fontSize: 13, color: '#374151' }}>
                      {deal.expected_close_date ? new Date(deal.expected_close_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      {owner ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 10 }}>{owner.first_name?.[0]}{owner.last_name?.[0]}</div>
                          <span style={{ fontSize: 13, color: '#374151' }}>{owner.first_name}</span>
                        </div>
                      ) : '—'}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ position: 'relative' }}>
                        <button className="crm-btn crm-btn-ghost" style={{ padding: '4px 8px' }} onClick={() => setOpenMenuId(openMenuId === deal.id ? null : deal.id)}>
                          <MoreVertical size={14} />
                        </button>
                        {openMenuId === deal.id && (
                          <div style={{ position: 'absolute', right: 0, top: '100%', zIndex: 50, background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.12)', minWidth: 150, padding: 4 }}>
                            {[
                              ...(canWrite ? [{ label: 'Edit', icon: <Edit2 size={13} />, onClick: () => { setEditingDeal(deal); setOpenMenuId(null); }, color: '#374151' }] : []),
                              ...(canWrite && deal.stage !== 'Won' && deal.stage !== 'Lost' ? [
                                { label: 'Mark Won',  icon: <CheckCircle size={13} />, onClick: () => { setMarkingWonDeal(deal);  setOpenMenuId(null); }, color: '#059669' },
                                { label: 'Mark Lost', icon: <XCircle size={13} />,    onClick: () => { setMarkingLostDeal(deal); setOpenMenuId(null); }, color: '#dc2626' },
                              ] : []),
                              ...(canWrite && (deal.stage === 'Won' || deal.stage === 'Lost') ? [
                                { label: 'Reopen', icon: <RotateCcw size={13} />, onClick: () => { handleReopenDeal(deal); setOpenMenuId(null); }, color: '#2563eb' },
                              ] : []),
                              ...(canDelete ? [{ label: 'Delete', icon: <Trash2 size={13} />, onClick: () => { setDeletingDeal(deal); setOpenMenuId(null); }, color: '#dc2626' }] : []),
                            ].map(item => (
                              <button key={item.label} onClick={item.onClick} style={{ width: '100%', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: item.color, borderRadius: 6, textAlign: 'left' }}>
                                {item.icon} {item.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="crm-pagination">
              <span>Showing {Math.min((page-1)*pageSize+1, totalDeals)}–{Math.min(page*pageSize, totalDeals)} of {totalDeals}</span>
              <div className="crm-pagination-btns">
                <button className="crm-pagination-btn" onClick={() => setPage(p => p-1)} disabled={page===1}>‹</button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i+1).map(n => (
                  <button key={n} className={`crm-pagination-btn${n===page?' active':''}`} onClick={() => setPage(n)}>{n}</button>
                ))}
                {totalPages > 5 && <span style={{ padding: '0 4px' }}>…</span>}
                <button className="crm-pagination-btn" onClick={() => setPage(p => p+1)} disabled={page>=totalPages}>›</button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── KANBAN VIEW ─────────────────────────────────────────── */}
      {viewMode === 'kanban' && (
        <div className="crm-kanban">
          {STAGES.map(stage => {
            const deals = localDeals.filter(d => d.stage === stage.id);
            const total = stageTotal(localDeals, stage.id);
            return (
              <div key={stage.id} className="crm-kanban-col"
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleDrop(stage.id)}
              >
                <div className="crm-kanban-col-header">
                  <div>
                    <div className="crm-kanban-col-title" style={{ color: stage.color }}>{stage.label.toUpperCase()}</div>
                    <div className="crm-kanban-col-amount">{currencySymbol}{total.toLocaleString('en-US', { maximumFractionDigits: 0 })}</div>
                  </div>
                  <div className="crm-kanban-col-count">{deals.length}</div>
                </div>
                <div className="crm-kanban-body">
                  {deals.map(deal => {
                    const customer = getCustomer(deal.customer_id);
                    const owner    = getUser(deal.owner_id);
                    const rotting  = isDealRotting(deal);
                    return (
                      <div key={deal.id} className="crm-kanban-card"
                        draggable onDragStart={() => handleDragStart(deal.id)}
                        onClick={() => navigate(`/deals/${deal.id}`)}
                        style={{ border: rotting?.isRotting ? '2px solid #f59e0b' : undefined, background: rotting?.isRotting ? '#fffbeb' : undefined, position: 'relative' }}
                      >
                        {rotting?.isRotting && <span title={`No update in ${rotting.days} days`} style={{ position: 'absolute', top: 8, right: 36 }}><Clock size={13} color="#dc2626" /></span>}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <div className="crm-kanban-card-title">{deal.name}</div>
                          <button onClick={e => { e.stopPropagation(); setOpenMenuId(openMenuId === deal.id ? null : deal.id); }} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, flexShrink: 0 }}>
                            <MoreVertical size={13} color="#9ca3af" />
                          </button>
                        </div>
                        {openMenuId === deal.id && (
                          <div style={{ position: 'absolute', right: 8, top: 32, zIndex: 50, background: 'white', border: '1px solid #e5e7eb', borderRadius: 8, boxShadow: '0 4px 12px rgba(0,0,0,0.12)', minWidth: 145, padding: 4 }}
                            onClick={e => e.stopPropagation()}>
                            {[
                              { label: 'Edit', icon: <Edit2 size={12} />, fn: () => { setEditingDeal(deal); setOpenMenuId(null); }, color: '#374151' },
                              ...(deal.stage !== 'Won' && deal.stage !== 'Lost' ? [
                                { label: 'Mark Won',  icon: <CheckCircle size={12} />, fn: () => { setMarkingWonDeal(deal);  setOpenMenuId(null); }, color: '#059669' },
                                { label: 'Mark Lost', icon: <XCircle size={12} />,    fn: () => { setMarkingLostDeal(deal); setOpenMenuId(null); }, color: '#dc2626' },
                              ] : [
                                { label: 'Reopen', icon: <RotateCcw size={12} />, fn: () => { handleReopenDeal(deal); setOpenMenuId(null); }, color: '#2563eb' },
                              ]),
                              { label: 'Delete', icon: <Trash2 size={12} />, fn: () => { setDeletingDeal(deal); setOpenMenuId(null); }, color: '#dc2626' },
                            ].map(item => (
                              <button key={item.label} onClick={item.fn} style={{ width: '100%', padding: '7px 12px', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: item.color, borderRadius: 5, textAlign: 'left' }}>
                                {item.icon} {item.label}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="crm-kanban-card-company">{customer ? `${customer.first_name} ${(customer as any).last_name ?? ''}`.trim() : '—'}</div>
                        <div className="crm-kanban-card-amount">{deal.amount ? `${currencySymbol}${Number(deal.amount).toLocaleString('en-US', { maximumFractionDigits: 0 })}` : '—'}</div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                          <div className="crm-kanban-card-meta">
                            {deal.probability != null ? `${deal.probability}% · ` : ''}
                            {deal.expected_close_date ? new Date(deal.expected_close_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                          </div>
                          <div className="crm-avatar" style={{ width: 22, height: 22, fontSize: 9 }}>
                            {owner ? `${owner.first_name?.[0] ?? ''}${(owner as any).last_name?.[0] ?? ''}` : 'A'}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {deals.length === 0 && <div className="crm-kanban-drop-zone">Drop here</div>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Drawers & Dialogs ────────────────────────────────────── */}
      <DealFormDrawer isOpen={isDealFormOpen} onClose={() => setIsDealFormOpen(false)} onSubmit={(data: any) => createDeal.mutate(data)} />

      <DealFormDrawer
        isOpen={!!editingDeal} onClose={() => setEditingDeal(null)}
        initialData={editingDeal ? { name: editingDeal.name, amount: editingDeal.amount?.toString(), stage: editingDeal.stage, probability: editingDeal.probability?.toString(), expected_close_date: editingDeal.expected_close_date ?? '', customer_id: editingDeal.customer_id ?? '', company_id: editingDeal.company_id ?? '', owner_id: editingDeal.owner_id, lost_reason: editingDeal.lost_reason ?? '' } : undefined}
        onSubmit={(data: any) => {
          if (!editingDeal) return;
          import('@/api/deals').then(({ dealsApi }) => {
            dealsApi.update(editingDeal.id, data, editingDeal.version)
              .then(() => { setLocalDeals(prev => prev.map(d => d.id === editingDeal.id ? { ...d, ...data } : d)); setEditingDeal(null); toast.success('Deal updated'); })
              .catch(() => toast.error('Failed to update deal'));
          });
        }}
      />

      <Dialog isOpen={!!deletingDeal} onClose={() => setDeletingDeal(null)} title="Delete Deal">
        <div style={{ padding: '12px 0 4px' }}>
          <p style={{ color: '#374151', marginBottom: 20 }}>Delete "<strong>{deletingDeal?.name}</strong>"? This cannot be undone.</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setDeletingDeal(null)}>Cancel</Button>
            <Button variant="primary" className="bg-red-600 text-white hover:bg-red-700" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      </Dialog>

      <Dialog isOpen={!!markingWonDeal} onClose={() => setMarkingWonDeal(null)} title="Mark as Won 🎉">
        <div style={{ padding: '12px 0 4px' }}>
          <p style={{ color: '#374151', marginBottom: 20 }}>Mark "<strong>{markingWonDeal?.name}</strong>" as Won?</p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setMarkingWonDeal(null)}>Cancel</Button>
            <Button variant="primary" className="bg-green-600 text-white hover:bg-green-700" onClick={() => { if (markingWonDeal) { updateDealStage(markingWonDeal, 'Won'); setMarkingWonDeal(null); } }}>Mark Won</Button>
          </div>
        </div>
      </Dialog>

      <Dialog isOpen={!!markingLostDeal} onClose={() => { setMarkingLostDeal(null); setLostReason(''); }} title="Mark as Lost">
        <div style={{ padding: '12px 0 4px' }}>
          <p style={{ color: '#374151', marginBottom: 12 }}>Mark "<strong>{markingLostDeal?.name}</strong>" as Lost?</p>
          <label style={{ fontSize: 12, fontWeight: 600, color: '#374151', textTransform: 'uppercase' }}>Reason</label>
          <select value={lostReason} onChange={e => setLostReason(e.target.value)} className="crm-filter-select" style={{ width: '100%', marginTop: 6, marginBottom: 20 }}>
            <option value="">Select reason…</option>
            {['Price', 'Competitor', 'No Budget', 'Timing', 'Lost Interest', 'Other'].map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => { setMarkingLostDeal(null); setLostReason(''); }}>Cancel</Button>
            <Button variant="primary" className="bg-red-600 text-white hover:bg-red-700" disabled={!lostReason}
              onClick={() => { if (markingLostDeal) { updateDealStage(markingLostDeal, 'Lost', { lost_reason: lostReason }); setMarkingLostDeal(null); setLostReason(''); } }}>
              Mark Lost
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
