import { useState } from 'react';
import { MessageSquare, Search, X, Loader2 } from 'lucide-react';
import { useCannedResponses } from '@/hooks/useCannedResponses';
import type { CannedResponseResponse } from '@/api/canned-responses';

interface CannedResponsePickerProps {
  onSelect: (response: CannedResponseResponse) => void;
  onClose: () => void;
}

export function CannedResponsePicker({ onSelect, onClose }: CannedResponsePickerProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const { data: responsesData, isLoading } = useCannedResponses();
  const responses = responsesData?.data ?? [];

  const filteredResponses = responses.filter(r => {
    const matchesSearch = 
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.subject.toLowerCase().includes(search.toLowerCase()) ||
      r.body.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || r.category === categoryFilter;
    return matchesSearch && matchesCategory && r.is_active;
  });

  const categories = Array.from(new Set(responses.map(r => r.category).filter(Boolean)));

  const handleSelect = (response: CannedResponseResponse) => {
    onSelect(response);
    onClose();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={onClose} />
      <div style={{
        position: 'relative',
        width: 600,
        maxWidth: '95%',
        maxHeight: '80vh',
        background: 'white',
        borderRadius: 12,
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <MessageSquare size={20} color="#2563eb" />
            <h2 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Canned Responses</h2>
          </div>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Search & Filter */}
        <div style={{ padding: '16px 20px', borderBottom: '1px solid #e5e7eb', display: 'flex', gap: 12 }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }} />
            <input
              className="crm-filter-input"
              style={{ width: '100%', paddingLeft: 32 }}
              placeholder="Search responses..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="crm-filter-select"
            style={{ width: 150 }}
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 10, color: '#6b7280' }}>
              <Loader2 size={18} className="animate-spin" /> Loading responses...
            </div>
          ) : filteredResponses.length === 0 ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#6b7280' }}>
              No canned responses found
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {filteredResponses.map(response => (
                <div
                  key={response.id}
                  onClick={() => handleSelect(response)}
                  style={{
                    padding: 16,
                    borderRadius: 8,
                    border: '1px solid #e5e7eb',
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                    background: 'white',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.borderColor = '#2563eb'}
                  onMouseLeave={(e) => e.currentTarget.style.borderColor = '#e5e7eb'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div style={{ fontWeight: 600, color: '#111827', fontSize: 14 }}>{response.name}</div>
                    <span style={{
                      background: '#f3f4f6',
                      color: '#374151',
                      padding: '2px 8px',
                      borderRadius: 4,
                      fontSize: 11,
                      fontWeight: 500,
                    }}>
                      {response.category}
                    </span>
                  </div>
                  <div style={{ fontWeight: 500, color: '#2563eb', fontSize: 13, marginBottom: 6 }}>
                    {response.subject}
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280', lineHeight: 1.5, maxHeight: 60, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {response.body}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '12px 20px', borderTop: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280', textAlign: 'center' }}>
          {filteredResponses.length} response{filteredResponses.length !== 1 ? 's' : ''} available
        </div>
      </div>
    </div>
  );
}
