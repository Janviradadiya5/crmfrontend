import { useState, useEffect } from 'react';
import { Download, Plus, Search, Filter, Loader2, AlertCircle, RefreshCw, Upload, Trash2 } from 'lucide-react';
import { useProducts, useDeleteProduct } from '@/hooks/useProducts';
import { usePermission, useCurrency } from '@/hooks/usePermission';
import { ProductFormDrawer } from '@/components/modules/ProductFormDrawer';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { productsApi } from '@/api/products';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function ProductsPage() {
  const canRead = usePermission('products:read');
  const canWrite = usePermission('products:write');
  const canDelete = usePermission('products:delete');
  const { currencySymbol } = useCurrency();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteDialog, setShowBulkDeleteDialog] = useState(false);
  const pageSize = 50;

  useEffect(() => { setPage(1); }, [search, typeFilter, categoryFilter]);

  const queryParams = {
    skip: (page - 1) * pageSize,
    limit: pageSize,
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(typeFilter ? { type: typeFilter } : {}),
    ...(categoryFilter ? { category: categoryFilter } : {}),
  };

  const { data: productsData, isLoading, error, refetch } = useProducts(queryParams);
  const deleteProduct = useDeleteProduct();
  const queryClient = useQueryClient();

  if (isLoading) return <div style={{ padding: 48, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: '#6b7280' }}><Loader2 size={18} className="animate-spin" /> Loading products...</div>;

  if (!canRead) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '400px', gap: '16px', padding: '24px' }}>
        <div style={{ fontSize: '48px' }}>🔒</div>
        <h2 style={{ fontSize: '20px', fontWeight: 600, margin: 0 }}>Access Denied</h2>
        <p style={{ fontSize: '14px', color: '#6b7280', margin: 0, textAlign: 'center', maxWidth: '400px' }}>
          You do not have permission to access Products. Please contact your administrator.
        </p>
      </div>
    );
  }

  if (error) return <div style={{ padding: 48, textAlign: 'center' }}><AlertCircle size={32} color="#dc2626" style={{ marginBottom: 8 }} /><div>Failed to load products</div><button className="crm-btn crm-btn-ghost" style={{ marginTop: 12 }} onClick={() => refetch()}><RefreshCw size={14} /> Retry</button></div>;

  const products = productsData?.data || [];
  const total = productsData?.meta?.total || 0;
  const totalPages = Math.ceil(total / pageSize);

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(products.map(p => p.id)));
    } else {
      setSelectedIds(new Set());
    }
  };

  const handleSelectOne = (id: string, checked: boolean) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (checked) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  };

  const handleClearFilters = () => {
    setSearch('');
    setTypeFilter('');
    setCategoryFilter('');
  };

  const handleBulkDelete = () => {
    selectedIds.forEach(id => {
      deleteProduct.mutate(id);
    });
    setSelectedIds(new Set());
    setShowBulkDeleteDialog(false);
  };

  const handleToggleActive = async () => {
    const promises = Array.from(selectedIds).map(async (id: string) => {
      const product = products.find(p => p.id === id);
      if (product) {
        try {
          await productsApi.update(id, { is_active: !product.is_active }, product.version);
        } catch (error: any) {
          toast.error(error.response?.data?.message || 'Failed to update product');
        }
      }
    });
    await Promise.all(promises);
    queryClient.invalidateQueries({ queryKey: ['products'] });
    setSelectedIds(new Set());
  };

  return (
    <div>
      {/* Header */}
      <div className="crm-page-header">
        <div>
          <h1 className="crm-page-title">Products & Services</h1>
          <p className="crm-page-subtitle">Manage your catalog, pricing, and availability.</p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          {canWrite && (
            <button className="crm-btn crm-btn-primary" onClick={() => setIsCreateOpen(true)}>
              <Plus size={14} /> New Item
            </button>
          )}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="crm-filter-row" style={{ marginTop: 24, marginBottom: 20 }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
          <input className="crm-filter-input" style={{ width: '100%' }} placeholder="Search by SKU or Name..."
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="crm-filter-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
            <option value="">Type: All</option>
            <option value="Product">Product</option>
            <option value="Service">Service</option>
          </select>
          <select className="crm-filter-select" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
            <option value="">Category: All</option>
            <option value="Software">Software</option>
            <option value="Hardware">Hardware</option>
            <option value="Consulting">Consulting</option>
            <option value="Support">Support</option>
            <option value="Training">Training</option>
          </select>
          <button className="crm-btn crm-btn-ghost" onClick={handleClearFilters} style={{ background: 'white', border: '1px solid #e5e7eb', color: '#6b7280' }}>
            <Filter size={13} /> Clear
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div style={{ 
          position: 'fixed', 
          bottom: 24, 
          left: '50%', 
          transform: 'translateX(-50%)', 
          background: '#1f2937', 
          color: 'white', 
          padding: '12px 20px', 
          borderRadius: 8, 
          display: 'flex', 
          alignItems: 'center', 
          gap: 16, 
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)', 
          zIndex: 100 
        }}>
          <span style={{ fontSize: 14, fontWeight: 500 }}>{selectedIds.size} item{selectedIds.size !== 1 ? 's' : ''} selected</span>
          <div style={{ width: 1, height: 20, background: '#374151' }}></div>
          {canWrite && (
            <button 
              className="crm-btn crm-btn-ghost" 
              onClick={handleToggleActive}
              style={{ color: 'white', border: 'none', background: 'transparent' }}
            >
              Toggle Active
            </button>
          )}
          {canDelete && (
            <button 
              className="crm-btn crm-btn-ghost" 
              onClick={() => setShowBulkDeleteDialog(true)}
              style={{ color: '#f87171', border: 'none', background: 'transparent' }}
            >
              <Trash2 size={14} /> Delete Selected
            </button>
          )}
          <button 
            className="crm-btn crm-btn-ghost" 
            onClick={() => setSelectedIds(new Set())}
            style={{ color: '#9ca3af', border: 'none', background: 'transparent' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Table Box */}
      <div className="crm-table-wrap">
        <table className="crm-table">
          <thead>
            <tr>
              <th style={{ width: 40, paddingRight: 0 }}>
                <input 
                  type="checkbox" 
                  checked={selectedIds.size === products.length && products.length > 0}
                  onChange={(e) => handleSelectAll(e.target.checked)}
                  style={{ borderRadius: 4, border: '1px solid #d1d5db' }} 
                />
              </th>
              <th>NAME</th>
              <th>SKU</th>
              <th>TYPE</th>
              <th>CATEGORY</th>
              <th style={{ textAlign: 'right' }}>UNIT PRICE</th>
              <th style={{ textAlign: 'right' }}>TAX RATE</th>
              <th style={{ textAlign: 'right' }}>STATUS</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr 
                key={p.id} 
                onClick={() => setEditingProduct(p)}
                style={{ cursor: 'pointer' }}
              >
                <td style={{ paddingRight: 0 }} onClick={(e) => e.stopPropagation()}>
                  <input 
                    type="checkbox" 
                    checked={selectedIds.has(p.id)}
                    onChange={(e) => handleSelectOne(p.id, e.target.checked)}
                    style={{ borderRadius: 4, border: '1px solid #d1d5db' }} 
                  />
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div className="crm-avatar" style={{ width: 32, height: 32, background: '#f3f4f6', color: '#4b5563', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {p.type === 'Service' ? 'S' : 'P'}
                    </div>
                    <div>
                      <div style={{ fontWeight: 500, color: '#111827', fontSize: 13.5, marginBottom: 2 }}>{p.name}</div>
                      <div style={{ fontSize: 12, color: '#6b7280' }}>{p.description || '—'}</div>
                    </div>
                  </div>
                </td>
                <td style={{ fontSize: 13, color: '#4b5563' }}>{p.sku || '—'}</td>
                <td>
                  <span style={{
                    fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                    background: p.type === 'Service' ? '#ede9fe' : '#fef3c7',
                    color: p.type === 'Service' ? '#6d28d9' : '#d97706'
                  }}>
                    {p.type}
                  </span>
                </td>
                <td style={{ fontSize: 13, color: '#374151' }}>{p.category || '—'}</td>
                <td style={{ fontWeight: 600, color: '#111827', fontSize: 13, textAlign: 'right' }}>{currencySymbol}{p.unit_price.toFixed(2)}</td>
                <td style={{ fontSize: 13, color: '#4b5563', textAlign: 'right' }}>{p.tax_rate}%</td>
                <td style={{ textAlign: 'right' }}>
                  <span style={{
                    display: 'inline-block',
                    fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 12,
                    background: p.is_active ? '#d1fae5' : '#e5e7eb',
                    color: p.is_active ? '#059669' : '#6b7280'
                  }}>
                    {p.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Pagination footer */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ fontSize: 13, color: '#6b7280' }}>
            Showing {Math.min((page - 1) * pageSize + 1, total)} to {Math.min(page * pageSize, total)} of {total} items
          </div>
          <div style={{ display: 'flex', gap: 4 }}>
            <button 
              className="crm-btn crm-btn-ghost" 
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 10px', color: page === 1 ? '#9ca3af' : '#374151', cursor: page === 1 ? 'not-allowed' : 'pointer' }}
              onClick={() => page > 1 && setPage(page - 1)}
              disabled={page === 1}
            >
              &lt;
            </button>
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
              style={{ background: 'white', border: '1px solid #e5e7eb', padding: '6px 10px', color: page >= totalPages ? '#9ca3af' : '#374151', cursor: page >= totalPages ? 'not-allowed' : 'pointer' }}
              onClick={() => page < totalPages && setPage(page + 1)}
              disabled={page >= totalPages}
            >
              &gt;
            </button>
          </div>
        </div>
      </div>

      <ProductFormDrawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        mode="create"
      />

      <ProductFormDrawer
        isOpen={!!editingProduct}
        onClose={() => setEditingProduct(null)}
        mode="edit"
        initialData={editingProduct}
      />


      <ConfirmDialog
        isOpen={showBulkDeleteDialog}
        onClose={() => setShowBulkDeleteDialog(false)}
        onConfirm={handleBulkDelete}
        title="Delete Products"
        description={`Delete ${selectedIds.size} product${selectedIds.size !== 1 ? 's' : ''}? This action cannot be undone.`}
        confirmText="Delete"
        variant="error"
      />
    </div>
  );
}
