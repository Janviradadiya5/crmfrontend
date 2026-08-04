import { useState } from 'react';
import { Search, X } from 'lucide-react';
import { useProducts } from '@/hooks/useProducts';
import { useCurrency } from '@/hooks/usePermission';
import type { ProductResponse } from '@/types/product';

interface ProductSearchProps {
  value: string | null;
  onChange: (productId: string | null, product: ProductResponse | null) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ProductSearch({ value, onChange, placeholder = 'Search products...', disabled = false }: ProductSearchProps) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const { data: productsData } = useProducts();
  const { currencySymbol } = useCurrency();

  const products = productsData?.data ?? [];

  const filteredProducts = products.filter((product) =>
    !search || product.name.toLowerCase().includes(search.toLowerCase())
  );

  const selectedProduct = products.find(p => p.id === value);

  const handleSelect = (product: ProductResponse) => {
    onChange(product.id, product);
    setSearch('');
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange(null, null);
    setSearch('');
  };

  return (
    <div style={{ position: 'relative' }}>
      {/* Input */}
      <div style={{ position: 'relative' }}>
        {selectedProduct ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 12px', border: '1px solid #d1d5db', borderRadius: 6, background: 'white' }}>
            <span style={{ flex: 1, fontSize: 13 }}>{selectedProduct.name}</span>
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              style={{ background: 'none', border: 'none', cursor: disabled ? 'not-allowed' : 'pointer', padding: 2 }}
            >
              <X size={14} color="#6b7280" />
            </button>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              type="text"
              className="crm-filter-input"
              style={{ width: '100%', paddingLeft: 36, padding: '6px 12px 6px 36px', fontSize: 13 }}
              placeholder={placeholder}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              disabled={disabled}
            />
          </div>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && !selectedProduct && (
        <div style={{
          position: 'absolute',
          top: '100%',
          left: 0,
          right: 0,
          marginTop: 4,
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: 6,
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
          maxHeight: 200,
          overflowY: 'auto',
          zIndex: 10,
        }}>
          {filteredProducts.length === 0 ? (
            <div style={{ padding: 12, textAlign: 'center', color: '#6b7280', fontSize: 13 }}>
              {search ? 'No products found' : 'No products available'}
            </div>
          ) : (
            filteredProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => handleSelect(product)}
                style={{
                  padding: '8px 12px',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f3f4f6',
                  fontSize: 13,
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#f9fafb'}
                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
              >
                <div style={{ fontWeight: 500, color: '#111827' }}>{product.name}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  {currencySymbol}{product.unit_price?.toFixed(2) || '0.00'} {product.tax_rate ? `(Tax: ${(product.tax_rate * 100).toFixed(0)}%)` : ''}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
