import { useEffect, useState } from 'react';
import { Plus, Search, Download } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useInvoices, useCreateInvoice, useGenerateInvoicePdf } from '@/hooks/useInvoices';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import type { InvoiceResponse } from '@/types/invoice';
import { InvoiceFormDrawer } from '@/components/modules/InvoiceFormDrawer';
import { DateRangeFilter } from '@/components/common/DateRangeFilter';
import { toast } from 'sonner';
import { useCustomerLabel } from '@/hooks/useEntityLabel';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    Paid: 'crm-badge crm-badge-paid',
    Overdue: 'crm-badge crm-badge-overdue',
    Sent: 'crm-badge crm-badge-sent',
    Draft: 'crm-badge crm-badge-draft',
  };
  return map[status] ?? 'crm-badge crm-badge-draft';
};

function CustomerLinkCell({ customerId }: { customerId?: string }) {
  const label = useCustomerLabel(customerId);
  if (!customerId) return <span style={{ fontWeight: 500, color: '#111827', fontSize: 13 }}>—</span>;

  return (
    <Link
      to={`/customers/${customerId}`}
      onClick={(e) => e.stopPropagation()}
      style={{ fontWeight: 500, color: '#2563eb', fontSize: 13, textDecoration: 'none' }}
    >
      {label || customerId}
    </Link>
  );
}

export function InvoicesPage() {
  const canRead = usePermission('invoices:read');
  const canWrite = usePermission('invoices:write');
  const { currencySymbol } = useCurrency();
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateField, setDateField] = useState<'created_at' | 'due_date'>('created_at');
  
  // No default date filter — show all records by default
  const [dateRange, setDateRange] = useState<{ start_date?: string; end_date?: string; preset: string }>({ preset: 'all' });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isInvoiceFormOpen, setIsInvoiceFormOpen] = useState(false);
  const navigate = useNavigate();
  const createInvoice = useCreateInvoice();
  const generatePdf = useGenerateInvoicePdf();

  const handleGeneratePdf = (invoiceId: string) => {
    generatePdf.mutate(invoiceId);
  };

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

  const { data: invoicesData, isLoading, refetch } = useInvoices(queryParams);

  const invoices: InvoiceResponse[] = invoicesData?.data ?? [];
  const total = invoicesData?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const handleCreateInvoice = (data: any) => {
    createInvoice.mutate(data, { onSuccess: () => setIsInvoiceFormOpen(false) });
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) setSelectedIds(new Set(invoices.map((i) => i.id)));
    else setSelectedIds(new Set());
  };

  const handleToggleOne = (id: string, checked: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  // Summary stats
  const totalUnpaid = invoices
    .filter(i => i.status !== 'Paid' && i.status !== 'Cancelled')
    .reduce((s, i) => s + (i.total_amount - i.amount_paid), 0);
  const overdue = invoices.filter(i => i.status === 'Overdue');
  const overdueAmount = overdue.reduce((s, i) => s + (i.total_amount - i.amount_paid), 0);
  const paid = invoices.filter(i => i.status === 'Paid');
  const paidMTD = paid.reduce((s, i) => s + i.total_amount, 0);

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Invoices. Please contact your administrator.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Invoices</h1>
          <p className="crm-page-subtitle">Manage, track, and create customer invoices.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsInvoiceFormOpen(true)}>
              <Plus size={14} /> Create Invoice
            </button>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">TOTAL UNPAID</div>
              <div className="crm-stat-value">{currencySymbol}{totalUnpaid.toLocaleString('en-US', { minimumFractionDigits: 2 })}</div>
              <div className="crm-stat-delta up" style={{ marginTop: 6 }}>↗ 12% vs last month</div>
            </div>
            <div style={{ background: '#f3f4f6', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
            </div>
          </div>
        </div>
        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">OVERDUE AMOUNT</div>
              <div className="crm-stat-value" style={{ color: '#dc2626' }}>
                {currencySymbol}{overdueAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 12, color: '#dc2626', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                ⚠ {overdue.length} invoice{overdue.length !== 1 ? 's' : ''} overdue
              </div>
            </div>
            <div style={{ background: '#fee2e2', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
          </div>
        </div>
        <div className="crm-stat-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div className="crm-stat-label">PAID (MTD)</div>
              <div className="crm-stat-value" style={{ color: '#16a34a' }}>
                {currencySymbol}{paidMTD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </div>
              <div style={{ fontSize: 12, color: '#16a34a', marginTop: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
                ✓ {paid.length} invoices paid
              </div>
            </div>
            <div style={{ background: '#d1fae5', borderRadius: 8, padding: 8 }}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="crm-filter-row" style={{ marginBottom: 0 }}>
        <div style={{ position: 'relative' }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input
            className="crm-filter-input"
            placeholder="Search customer or invoice #"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="crm-filter-select"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="Draft">Draft</option>
          <option value="Sent">Sent</option>
          <option value="Paid">Paid</option>
          <option value="Overdue">Overdue</option>
        </select>
        <select className="crm-filter-select" value={dateField} onChange={(e) => setDateField(e.target.value as any)}>
          <option value="created_at">Created Date</option>
          <option value="due_date">Due Date</option>
        </select>
        <div style={{ minWidth: 280 }}>
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
        </div>
      </div>

      {/* Table */}
      <div className="crm-table-wrap" style={{ marginTop: 16 }}>
        {isLoading ? (
          <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>Loading invoices...</div>
        ) : (
          <>
            <table className="crm-table">
              <thead>
                <tr>
                  <th style={{ width: 40, paddingRight: 0 }}>
                    <input
                      type="checkbox"
                      className="crm-checkbox"
                      checked={invoices.length > 0 && selectedIds.size === invoices.length}
                      onChange={(e) => handleSelectAll(e.target.checked)}
                    />
                  </th>
                  <th>INVOICE #</th>
                  <th>CUSTOMER</th>
                  <th>AMOUNT</th>
                  <th>STATUS</th>
                  <th>DUE DATE</th>
                  <th>RECURRENCE</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 40, color: '#6b7280' }}>
                      No invoices found.
                    </td>
                  </tr>
                ) : invoices.map((inv) => (
                  <tr key={inv.id} onClick={() => navigate(`/invoices/${inv.id}`)}>
                    <td style={{ paddingRight: 0 }} onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="crm-checkbox"
                        checked={selectedIds.has(inv.id)}
                        onChange={(e) => handleToggleOne(inv.id, e.target.checked)}
                      />
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#111827', fontSize: 13 }}>{inv.invoice_number}</span>
                    </td>
                    <td>
                      <CustomerLinkCell customerId={inv.customer_id} />
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: '#111827' }}>
                        {currencySymbol}{inv.total_amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </span>
                    </td>
                    <td>
                      <span className={statusBadge(inv.status)}>{inv.status}</span>
                    </td>
                    <td>
                      <span style={{ color: inv.status === 'Overdue' ? '#dc2626' : '#374151', fontWeight: inv.status === 'Overdue' ? 600 : 400 }}>
                        {inv.due_date ? new Date(inv.due_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                      </span>
                    </td>
                    <td>
                      {inv.recurrence_rule ? (
                        <div>
                          <span style={{
                            background: '#dbeafe',
                            color: '#1e40af',
                            padding: '2px 8px',
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 600,
                            textTransform: 'capitalize'
                          }}>
                            {inv.recurrence_rule}
                          </span>
                          {inv.next_invoice_date && (
                            <div style={{ fontSize: 11, color: '#6b7280', marginTop: 2 }}>
                              Next: {new Date(inv.next_invoice_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: 13 }}>—</span>
                      )}
                    </td>
                    <td onClick={e => e.stopPropagation()}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button 
                          className="crm-btn crm-btn-ghost" 
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => navigate(`/invoices/${inv.id}`)}
                        >
                          View
                        </button>
                        <button 
                          className="crm-btn crm-btn-ghost" 
                          style={{ padding: '4px 10px', fontSize: 12 }}
                          onClick={() => handleGeneratePdf(inv.id)}
                        >
                          PDF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {selectedIds.size > 0 && (
              <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: '#f9fafb' }}>
                <div style={{ fontSize: 13, color: '#374151' }}>
                  {selectedIds.size} invoice{selectedIds.size !== 1 ? 's' : ''} selected
                </div>
              </div>
            )}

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

      <InvoiceFormDrawer
        isOpen={isInvoiceFormOpen}
        onClose={() => setIsInvoiceFormOpen(false)}
        onSubmit={handleCreateInvoice}
      />
    </div>
  );
}
