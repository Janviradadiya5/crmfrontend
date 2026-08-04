import { useState } from 'react';
import { X, Filter, Calendar, User, Building2, Tag, Plus, Trash2 } from 'lucide-react';

interface FilterCondition {
  field: string;
  operator: string;
  value: string;
}

interface AdvancedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (filters: FilterCondition[]) => void;
  entityType: string;
  availableFields?: Array<{ name: string; label: string; type: string }>;
}

const FIELD_OPERATORS: Record<string, Array<{ value: string; label: string }>> = {
  text: [
    { value: 'contains', label: 'Contains' },
    { value: 'equals', label: 'Equals' },
    { value: 'starts_with', label: 'Starts with' },
    { value: 'ends_with', label: 'Ends with' },
    { value: 'not_contains', label: 'Does not contain' },
  ],
  number: [
    { value: 'equals', label: 'Equals' },
    { value: 'greater_than', label: 'Greater than' },
    { value: 'less_than', label: 'Less than' },
    { value: 'between', label: 'Between' },
  ],
  date: [
    { value: 'equals', label: 'On' },
    { value: 'after', label: 'After' },
    { value: 'before', label: 'Before' },
    { value: 'between', label: 'Between' },
    { value: 'last_7_days', label: 'Last 7 days' },
    { value: 'last_30_days', label: 'Last 30 days' },
    { value: 'this_month', label: 'This month' },
    { value: 'this_quarter', label: 'This quarter' },
  ],
  select: [
    { value: 'equals', label: 'Equals' },
    { value: 'not_equals', label: 'Does not equal' },
  ],
};

const DEFAULT_FIELDS: Record<string, Array<{ name: string; label: string; type: string }>> = {
  leads: [
    { name: 'name', label: 'Name', type: 'text' },
    { name: 'email', label: 'Email', type: 'text' },
    { name: 'company', label: 'Company', type: 'text' },
    { name: 'status', label: 'Status', type: 'select' },
    { name: 'source', label: 'Source', type: 'select' },
    { name: 'score', label: 'Lead Score', type: 'number' },
    { name: 'created_at', label: 'Created Date', type: 'date' },
    { name: 'expected_close_date', label: 'Expected Close Date', type: 'date' },
  ],
  deals: [
    { name: 'name', label: 'Deal Name', type: 'text' },
    { name: 'amount', label: 'Amount', type: 'number' },
    { name: 'stage', label: 'Stage', type: 'select' },
    { name: 'probability', label: 'Probability', type: 'number' },
    { name: 'created_at', label: 'Created Date', type: 'date' },
    { name: 'expected_close_date', label: 'Expected Close Date', type: 'date' },
  ],
  customers: [
    { name: 'name', label: 'Customer Name', type: 'text' },
    { name: 'email', label: 'Email', type: 'text' },
    { name: 'status', label: 'Status', type: 'select' },
    { name: 'total_revenue', label: 'Total Revenue', type: 'number' },
    { name: 'created_at', label: 'Created Date', type: 'date' },
  ],
  tickets: [
    { name: 'subject', label: 'Subject', type: 'text' },
    { name: 'status', label: 'Status', type: 'select' },
    { name: 'priority', label: 'Priority', type: 'select' },
    { name: 'category', label: 'Category', type: 'select' },
    { name: 'created_at', label: 'Created Date', type: 'date' },
  ],
};

export function AdvancedSearchModal({
  isOpen,
  onClose,
  onApply,
  entityType,
  availableFields,
}: AdvancedSearchModalProps) {
  const [conditions, setConditions] = useState<FilterCondition[]>([]);
  const [logicOperator, setLogicOperator] = useState<'AND' | 'OR'>('AND');

  const fields = availableFields || DEFAULT_FIELDS[entityType] || DEFAULT_FIELDS.leads;

  const addCondition = () => {
    setConditions([...conditions, { field: fields[0].name, operator: 'contains', value: '' }]);
  };

  const removeCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index: number, updates: Partial<FilterCondition>) => {
    setConditions(conditions.map((c, i) => (i === index ? { ...c, ...updates } : c)));
  };

  const handleApply = () => {
    const validConditions = conditions.filter(c => c.value.trim() !== '');
    onApply(validConditions);
    onClose();
  };

  const getFieldOperators = (fieldType: string) => {
    return FIELD_OPERATORS[fieldType] || FIELD_OPERATORS.text;
  };

  const getFieldType = (fieldName: string) => {
    const field = fields.find(f => f.name === fieldName);
    return field?.type || 'text';
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={onClose} />
      <div style={{ position: 'relative', background: 'white', borderRadius: 8, width: 600, maxHeight: '80vh', overflow: 'auto', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Advanced Search</h3>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Logic Operator */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Match Conditions</label>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              onClick={() => setLogicOperator('AND')}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                border: logicOperator === 'AND' ? '2px solid #2563eb' : '2px solid #e5e7eb',
                background: 'white',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: logicOperator === 'AND' ? 600 : 500,
                color: logicOperator === 'AND' ? '#2563eb' : '#374151',
              }}
            >
              AND (All conditions)
            </button>
            <button
              type="button"
              onClick={() => setLogicOperator('OR')}
              style={{
                padding: '8px 16px',
                borderRadius: 6,
                border: logicOperator === 'OR' ? '2px solid #2563eb' : '2px solid #e5e7eb',
                background: 'white',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: logicOperator === 'OR' ? 600 : 500,
                color: logicOperator === 'OR' ? '#2563eb' : '#374151',
              }}
            >
              OR (Any condition)
            </button>
          </div>
        </div>

        {/* Conditions */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: '#374151' }}>Filter Conditions</label>
            <button
              type="button"
              onClick={addCondition}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                padding: '6px 12px',
                borderRadius: 6,
                border: '1px solid #e5e7eb',
                background: 'white',
                cursor: 'pointer',
                fontSize: 12,
                color: '#374151',
              }}
            >
              <Plus size={12} /> Add Condition
            </button>
          </div>

          {conditions.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', background: '#f9fafb', borderRadius: 6, border: '1px dashed #d1d5db' }}>
              <Filter size={24} style={{ color: '#9ca3af', marginBottom: 8 }} />
              <div style={{ fontSize: 13, color: '#6b7280' }}>No filters added</div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>Click "Add Condition" to create filters</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {conditions.map((condition, index) => {
                const fieldType = getFieldType(condition.field);
                const operators = getFieldOperators(fieldType);

                return (
                  <div key={index} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <select
                      className="crm-filter-select"
                      style={{ flex: 1, padding: '8px 12px' }}
                      value={condition.field}
                      onChange={e => updateCondition(index, { field: e.target.value, operator: 'contains', value: '' })}
                    >
                      {fields.map(field => (
                        <option key={field.name} value={field.name}>{field.label}</option>
                      ))}
                    </select>

                    <select
                      className="crm-filter-select"
                      style={{ flex: 1, padding: '8px 12px' }}
                      value={condition.operator}
                      onChange={e => updateCondition(index, { operator: e.target.value })}
                    >
                      {operators.map(op => (
                        <option key={op.value} value={op.value}>{op.label}</option>
                      ))}
                    </select>

                    {fieldType === 'date' && ['last_7_days', 'last_30_days', 'this_month', 'this_quarter'].includes(condition.operator) ? (
                      <div style={{ flex: 1, padding: '8px 12px', background: '#f3f4f6', borderRadius: 6, fontSize: 13, color: '#6b7280' }}>
                        Auto-calculated
                      </div>
                    ) : fieldType === 'date' ? (
                      <input
                        type="date"
                        className="crm-filter-input"
                        style={{ flex: 1, padding: '8px 12px' }}
                        value={condition.value}
                        onChange={e => updateCondition(index, { value: e.target.value })}
                      />
                    ) : fieldType === 'select' ? (
                      <select
                        className="crm-filter-select"
                        style={{ flex: 1, padding: '8px 12px' }}
                        value={condition.value}
                        onChange={e => updateCondition(index, { value: e.target.value })}
                      >
                        <option value="">Select...</option>
                        <option value="New">New</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Completed">Completed</option>
                        <option value="Won">Won</option>
                        <option value="Lost">Lost</option>
                      </select>
                    ) : (
                      <input
                        type={fieldType === 'number' ? 'number' : 'text'}
                        className="crm-filter-input"
                        style={{ flex: 1, padding: '8px 12px' }}
                        placeholder="Value..."
                        value={condition.value}
                        onChange={e => updateCondition(index, { value: e.target.value })}
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => removeCondition(index)}
                      style={{
                        padding: 8,
                        borderRadius: 6,
                        border: 'none',
                        background: 'transparent',
                        cursor: 'pointer',
                        color: '#dc2626',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 16, borderTop: '1px solid #e5e7eb' }}>
          <button className="crm-btn crm-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={handleApply}>
            Apply Filters ({conditions.filter(c => c.value.trim() !== '').length})
          </button>
        </div>
      </div>
    </div>
  );
}
