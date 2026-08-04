import { useState, useEffect } from 'react';
import { Download, Plus, Search, Loader2, AlertCircle, RefreshCw } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuotations, useCreateQuotation } from '@/hooks/useQuotations';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { QuotationFormDrawer } from '@/components/modules/QuotationFormDrawer';
import type { QuotationCreate } from '@/types/quotation';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { toast } from 'sonner';
import { useCustomerLabel, useDealLabel } from '@/hooks/useEntityLabel';

function CustomerLinkCell({ customerId }: { customerId?: string }) {
  const label = useCustomerLabel(customerId);
  if (!customerId) return <span style={{ fontSize: 13.5, color: '#374151' }}>—</span>;

  const initials = label
    ?.split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <Link
      to={`/customers/${customerId}`}
      onClick={(e) => e.stopPropagation()}
      style={{ display: 'flex', alignItems: 'center', gap: 8, textDecoration: 'none' }}
    >
      <div className="crm-avatar" style={{ width: 24, height: 24, fontSize: 11, background: '#f3f4f6', color: '#374151', fontWeight: 600 }}>
        {initials || '?'}
      </div>
      <span style={{ fontSize: 13.5, color: '#2563eb', fontWeight: 500 }}>
        {label || customerId}
      </span>
    </Link>
  );
}

function DealLinkCell({ dealId }: { dealId?: string | null }) {
  const label = useDealLabel(dealId ?? undefined);
  if (!dealId) return <span style={{ fontSize: 13, color: '#4b5563' }}>—</span>;

  return (
    <Link
      to={`/deals/${dealId}`}
      onClick={(e) => e.stopPropagation()}
      style={{ fontSize: 13, color: '#2563eb', fontWeight: 500, textDecoration: 'none' }}
    >
      {label || dealId}
    </Link>
  );
}

export function QuotationsPage() {
  const canRead = usePermission('quotations:read');
  const canWrite = usePermission('quotations:write');
  const { currencySymbol } = useCurrency();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateField, setDateField] = useState<'created_at' | 'valid_until'>('created_at');
  
  // No default date filter — show all records by default
  const [dateRange, setDateRange] = useState<{ start_date?: string; end_date?: string; preset: string }>({ preset: 'all' });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const pageSize = 50;
  const navigate = useNavigate();

  useEffect(() => {
    setPage(1);
    setSelectedIds(new Set());
  }, [search, statusFilter, dateRange, dateField]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(dateRange.start_date ? { start_date: dateRange.start_date } : {}),
    ...(dateRange.end_date ? { end_date: dateRange.end_date } : {}),
    ...(dateRange.start_date || dateRange.end_date ? { date_field: dateField } : {}),
  };

  const { data: quotationsData, isLoading, error, refetch } = useQuotations(queryParams);
  const createQuotation = useCreateQuotation();

  const quotations = quotationsData?.data ?? [];
  const total = quotationsData?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / pageSize);

  // Stats derived from current page data (real, not hardcoded)
  const accepted    = quotations.filter(q => q.status === 'Accepted').length;
  const pending     = quotations.filter(q => q.status === 'Sent').length;
  const rejected    = quotations.filter(q => q.status === 'Rejected').length;
  const pipeline    = quotations.reduce((s, q) => s + (q.total_amount ?? 0), 0);

  const handleCreate = (data: QuotationCreate) => {
    createQuotation.mutate(data, { onSuccess: () => setIsDrawerOpen(false) });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(quotations.map((q) => q.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleToggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Quotations. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (error) return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minHeight: 300, justifyContent: 'center' }}>
      <AlertCircle size={32} color="#dc2626" />
      <div style={{ fontWeight: 600 }}>Failed to load quotations</div>
      <button className="crm-btn crm-btn-ghost" onClick={() => refetch()}><RefreshCw size={14} /> Retry</button>
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Quotations</h1>
          <p className="crm-page-subtitle">Manage, track, and send quotes to your customers.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}>
              <Plus size={14} /> New Quote
            </button>
          )}
        </div>
      </div>

      {/* Cards Row — real data */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginTop: 24, marginBottom: 24 }}>
        {[
          { label: 'Total Pipeline', value: `${currencySymbol}${pipeline.toLocaleString()}`, color: '#111827' },
          { label: 'Accepted (page)', value: accepted, color: '#059669' },
          { label: 'Pending Review', value: pending, color: '#2563eb' },
          { label: 'Rejected', value: rejected, color: '#dc2626' },
        ].map(card => (
          <div key={card.label} style={{ background: 'white', borderRadius: 8, border: '1px solid #e5e7eb', padding: '16px 20px' }}>
            <div style={{ fontSize: 12, color: '#4b5563', fontWeight: 500, marginBottom: 8 }}>{card.label}</div>
            <div style={{ fontSize: 24, fontWeight: 600, color: card.color }}>
              {isLoading ? '—' : card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filter Row */}
      <div className="crm-filter-row" style={{ marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 450 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input className="crm-filter-input" style={{ width: '100%', paddingLeft: 32 }}
            placeholder="Search quote #, customer, or deal..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="crm-filter-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="">Status: All</option>
            <option value="Draft">Draft</option>
            <option value="Sent">Sent</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
            <option value="Expired">Expired</option>
          </select>
          <select className="crm-filter-select" value={dateField} onChange={(e) => setDateField(e.target.value as any)}>
            <option value="created_at">Created Date</option>
            <option value="valid_until">Valid Until</option>
          </select>
          <div style={{ minWidth: 280 }}>
            <DateRangeFilter value={dateRange} onChange={setDateRange} />
          </div>
        </div>
      </div>

      {/* Table Box */}
      <div className="crm-table-wrap">
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}>
            <Loader2 size={18} className="animate-spin" /> Loading quotations...
          </div>
        ) : quotations.length === 0 ? (
          <div style={{ padding: 60, textAlign: 'center', color: '#6b7280' }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>No quotations found</div>
            <div style={{ fontSize: 13, marginBottom: 16 }}>{search ? 'Try adjusting your search.' : 'Create your first quotation.'}</div>
            {!search && canWrite && <button className="crm-btn crm-btn-primary" onClick={() => setIsDrawerOpen(true)}><Plus size={14} /> New Quote</button>}
          </div>
        ) : (
        <>
        <table className="crm-table">
          <thead>
            <tr>
              <th style={{ width: 40, paddingRight: 0 }}>
                <input
                  type="checkbox"
                  className="crm-checkbox"
                  checked={quotations.length > 0 && selectedIds.size === quotations.length}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                />
              </th>
              <th>QUOTE #</th>
              <th>CUSTOMER</th>
              <th>DEAL</th>
              <th style={{ textAlign: 'right' }}>AMOUNT</th>
              <th>STATUS</th>
              <th>VALID UNTIL</th>
            </tr>
          </thead>
          <tbody>
            {quotations.map((q) => (
              <tr key={q.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/quotations/${q.id}`)}>
                <td style={{ paddingRight: 0 }} onClick={e => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    className="crm-checkbox"
                    checked={selectedIds.has(q.id)}
                    onChange={(e) => handleToggleOne(q.id, e.target.checked)}
                  />
                </td>
                <td style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{q.quotation_number}</td>
                <td>
                  <CustomerLinkCell customerId={q.customer_id} />
                </td>
                <td><DealLinkCell dealId={q.deal_id} /></td>
                <td style={{ fontWeight: 600, color: '#111827', fontSize: 13, textAlign: 'right' }}>{currencySymbol}{Number(q.total_amount ?? 0).toFixed(2)}</td>
                <td>
                  <span style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4, border: '1px solid #e5e7eb',
                    background: q.status === 'Accepted' ? '#ecfdf5' : q.status === 'Rejected' ? '#fef2f2' : q.status === 'Sent' ? '#eff6ff' : q.status === 'Draft' ? '#f9fafb' : q.status === 'Archived' ? '#f3f4f6' : '#fef3c7',
                    color: q.status === 'Accepted' ? '#059669' : q.status === 'Rejected' ? '#dc2626' : q.status === 'Sent' ? '#2563eb' : q.status === 'Draft' ? '#6b7280' : q.status === 'Archived' ? '#6b7280' : '#d97706',
                  }}>
                    {q.status}
                  </span>
                </td>
                <td style={{ fontSize: 13, color: '#6b7280' }}>
                  {q.valid_until ? new Date(q.valid_until).toLocaleDateString() : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {selectedIds.size > 0 && (
          <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f9fafb' }}>
            <div style={{ fontSize: 13, color: '#374151' }}>
              {selectedIds.size} quotation{selectedIds.size !== 1 ? 's' : ''} selected
            </div>
          </div>
        )}

        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: '#6b7280' }}>Showing {Math.min((page - 1) * pageSize + 1, total)}–{Math.min(page * pageSize, total)} of {total}</div>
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

      <QuotationFormDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
