import { useState, useRef, useEffect } from 'react';
import { Calendar, ChevronDown, X, Check } from 'lucide-react';

interface DateRangeFilterProps {
  value: { start_date?: string; end_date?: string; preset: string };
  onChange: (value: { start_date?: string; end_date?: string; preset: string }) => void;
}

const PRESETS = [
  { key: 'all', label: 'All Time' },
  { key: 'today', label: 'Today' },
  { key: 'last_7_days', label: 'Last 7 Days' },
  { key: 'last_30_days', label: 'Last 30 Days' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'custom', label: 'Custom Range' },
];

export function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [showCustomPicker, setShowCustomPicker] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setShowCustomPicker(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getDateRange = (preset: string) => {
    const now = new Date();
    
    switch (preset) {
      case 'all':
        return { start_date: undefined, end_date: undefined };
      case 'today': {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const lastDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        return { start_date: formatDate(firstDay), end_date: formatDate(lastDay) };
      }
      case 'last_7_days': {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const start = new Date(end);
        start.setDate(end.getDate() - 6); // include today - 6 = 7 days
        return { start_date: formatDate(start), end_date: formatDate(end) };
      }
      case 'last_30_days': {
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const start = new Date(end);
        start.setDate(end.getDate() - 29); // include today - 29 = 30 days
        return { start_date: formatDate(start), end_date: formatDate(end) };
      }
      case 'this_month': {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        return { start_date: formatDate(firstDay), end_date: formatDate(lastDay) };
      }
      case 'last_month': {
        const firstDay = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const lastDay = new Date(now.getFullYear(), now.getMonth(), 0);
        return { start_date: formatDate(firstDay), end_date: formatDate(lastDay) };
      }
      case 'custom':
      default:
        return { start_date: undefined, end_date: undefined };
    }
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatDisplayDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getCurrentLabel = () => {
    if (value.preset === 'all') return 'All Time';
    if (value.preset === 'custom' && value.start_date && value.end_date) {
      return `${formatDisplayDate(value.start_date)} – ${formatDisplayDate(value.end_date)}`;
    }
    const preset = PRESETS.find(p => p.key === value.preset);
    return preset?.label || 'All Time';
  };

  const handlePresetClick = (preset: string) => {
    if (preset === 'custom') {
      setShowCustomPicker(true);
      setCustomStart(value.start_date || '');
      setCustomEnd(value.end_date || '');
    } else {
      const range = getDateRange(preset);
      onChange({ ...range, preset });
      setIsOpen(false);
    }
  };

  const handleCustomApply = () => {
    if (customStart && customEnd) {
      onChange({ start_date: customStart, end_date: customEnd, preset: 'custom' });
      setIsOpen(false);
      setShowCustomPicker(false);
    }
  };

  const handleCustomCancel = () => {
    setShowCustomPicker(false);
    setCustomStart('');
    setCustomEnd('');
  };

  return (
    <div ref={dropdownRef} style={{ position: 'relative' }}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 16px',
          borderRadius: 10,
          border: '2px solid #e5e7eb',
          background: 'white',
          cursor: 'pointer',
          fontSize: 13,
          fontWeight: 500,
          color: '#374151',
          transition: 'all 0.2s',
          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = '#3b82f6';
          e.currentTarget.style.boxShadow = '0 2px 8px rgba(59, 130, 246, 0.15)';
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = '#e5e7eb';
          e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)';
        }}
      >
        <Calendar size={16} color="#6b7280" />
        <span>{getCurrentLabel()}</span>
        <ChevronDown size={14} color="#6b7280" style={{ transition: 'transform 0.2s', transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)' }} />
      </button>

      {isOpen && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 8px)',
          right: 0,
          width: 280,
          background: 'white',
          borderRadius: 16,
          border: '2px solid #e5e7eb',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.12)',
          zIndex: 50,
          overflow: 'hidden',
          animation: 'slideDown 0.2s ease-out',
        }}>
          {!showCustomPicker ? (
            <div style={{ padding: 8 }}>
              <div style={{ 
                padding: '8px 12px', 
                fontSize: 11, 
                fontWeight: 700, 
                color: '#6b7280', 
                letterSpacing: 0.5,
                textTransform: 'uppercase',
                marginBottom: 4,
              }}>
                Date Range
              </div>
              {PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  onClick={() => handlePresetClick(preset.key)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    border: 'none',
                    background: value.preset === preset.key ? 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)' : 'transparent',
                    cursor: 'pointer',
                    fontSize: 14,
                    fontWeight: 500,
                    color: value.preset === preset.key ? '#1d4ed8' : '#374151',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    transition: 'all 0.2s',
                    marginBottom: 4,
                  }}
                  onMouseEnter={(e) => {
                    if (value.preset !== preset.key) {
                      e.currentTarget.style.background = '#f3f4f6';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (value.preset !== preset.key) {
                      e.currentTarget.style.background = 'transparent';
                    }
                  }}
                >
                  <span>{preset.label}</span>
                  {value.preset === preset.key && (
                    <Check size={16} color="#3b82f6" />
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div style={{ padding: 20 }}>
              <div style={{ 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'space-between', 
                marginBottom: 16,
              }}>
                <div style={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 8, 
                  fontSize: 14, 
                  fontWeight: 600, 
                  color: '#111827' 
                }}>
                  <Calendar size={18} color="#3b82f6" />
                  Custom Range
                </div>
                <button
                  onClick={handleCustomCancel}
                  style={{
                    padding: 6,
                    borderRadius: 8,
                    border: 'none',
                    background: '#f3f4f6',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#e5e7eb';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#f3f4f6';
                  }}
                >
                  <X size={16} color="#6b7280" />
                </button>
              </div>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: 12, 
                    fontWeight: 600, 
                    color: '#374151', 
                    marginBottom: 6 
                  }}>
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '2px solid #e5e7eb',
                      fontSize: 13,
                      color: '#374151',
                      background: '#f9fafb',
                      cursor: 'pointer',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#3b82f6';
                      e.target.style.background = 'white';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.background = '#f9fafb';
                    }}
                  />
                </div>
                
                <div>
                  <label style={{ 
                    display: 'block', 
                    fontSize: 12, 
                    fontWeight: 600, 
                    color: '#374151', 
                    marginBottom: 6 
                  }}>
                    End Date
                  </label>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '10px 12px',
                      borderRadius: 8,
                      border: '2px solid #e5e7eb',
                      fontSize: 13,
                      color: '#374151',
                      background: '#f9fafb',
                      cursor: 'pointer',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#3b82f6';
                      e.target.style.background = 'white';
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb';
                      e.target.style.background = '#f9fafb';
                    }}
                  />
                </div>
                
                <button
                  onClick={handleCustomApply}
                  disabled={!customStart || !customEnd}
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: 10,
                    border: 'none',
                    background: customStart && customEnd 
                      ? 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)' 
                      : '#e5e7eb',
                    cursor: customStart && customEnd ? 'pointer' : 'not-allowed',
                    fontSize: 14,
                    fontWeight: 600,
                    color: customStart && customEnd ? 'white' : '#9ca3af',
                    transition: 'all 0.2s',
                    boxShadow: customStart && customEnd ? '0 4px 12px rgba(59, 130, 246, 0.3)' : 'none',
                  }}
                  onMouseEnter={(e) => {
                    if (customStart && customEnd) {
                      e.currentTarget.style.transform = 'translateY(-1px)';
                      e.currentTarget.style.boxShadow = '0 6px 16px rgba(59, 130, 246, 0.4)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    if (customStart && customEnd) {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
                    }
                  }}
                >
                  Apply Range
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
