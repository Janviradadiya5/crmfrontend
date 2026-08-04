import { useState } from 'react';
import { ENTITY_FIELDS, OPERATORS, TRIGGERS } from '@/lib/automationConfig';
import { Plus, X, Filter, Sparkles } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { AutomationSummary } from '@/components/modules/AutomationSummary';

interface Condition { field: string; operator: string; value: string; }
interface Props {
  triggerEvent: string;
  conditions: Condition[];
  onConditionsChange: (c: Condition[]) => void;
  onNext: () => void;
  onSkip: () => void;
}

const SELECT_STYLE: React.CSSProperties = {
  width: '100%',
  height: 44,
  padding: '0 12px',
  fontSize: 13,
  border: '2px solid #e5e7eb',
  borderRadius: 10,
  background: '#f9fafb',
  color: '#111827',
  appearance: 'auto',
  cursor: 'pointer',
};

const INPUT_STYLE: React.CSSProperties = {
  width: '100%',
  height: 44,
  padding: '0 12px',
  fontSize: 13,
  border: '2px solid #e5e7eb',
  borderRadius: 10,
  background: '#f9fafb',
  color: '#111827',
  outline: 'none',
  boxSizing: 'border-box',
};

export function ConditionsStep({ triggerEvent, conditions, onConditionsChange, onNext, onSkip }: Props) {
  const { data: usersData } = useUsers();
  const users = usersData?.data ?? [];

  const trigger = TRIGGERS.find(t => t.value === triggerEvent);
  const entity  = trigger?.entity || 'lead';
  const fields  = ENTITY_FIELDS[entity] || [];

  const add = () => {
    if (fields.length > 0)
      onConditionsChange([...conditions, { field: fields[0].value, operator: 'equals', value: '' }]);
  };

  const update = (i: number, patch: Partial<Condition>) =>
    onConditionsChange(conditions.map((c, idx) => idx === i ? { ...c, ...patch } : c));

  const remove = (i: number) =>
    onConditionsChange(conditions.filter((_, idx) => idx !== i));

  const getOptions = (f: any) => {
    if (f?.options?.length > 0) return f.options;
    if (f?.value === 'owner_id' || f?.value === 'assigned_to')
      return users.map((u: any) => ({ value: u.id, label: `${u.first_name} ${u.last_name}` }));
    return [];
  };

  const onFocus = (e: React.FocusEvent<HTMLSelectElement | HTMLInputElement>) => {
    e.target.style.borderColor = '#8b5cf6';
    e.target.style.background = 'white';
  };
  const onBlur = (e: React.FocusEvent<HTMLSelectElement | HTMLInputElement>) => {
    e.target.style.borderColor = '#e5e7eb';
    e.target.style.background = '#f9fafb';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h3 style={{ fontSize: 20, fontWeight: 700, color: '#1f2937', margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(139,92,246,0.3)' }}>
              <Filter size={20} color="white" />
            </div>
            Conditions
          </h3>
          <p style={{ fontSize: 14, color: '#6b7280', margin: '8px 0 0 50px' }}>
            Filter when this automation runs (optional — runs on all events if empty)
          </p>
        </div>
        <button type="button" onClick={onSkip} style={{ fontSize: 13, color: '#8b5cf6', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 600, padding: '8px 16px', borderRadius: 8 }}>
          Skip →
        </button>
      </div>

      {/* Empty state */}
      {conditions.length === 0 ? (
        <div style={{ padding: 48, border: '2px dashed #d1d5db', borderRadius: 16, background: '#f9fafb', textAlign: 'center', cursor: 'pointer' }}
          onClick={add}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#8b5cf6'; e.currentTarget.style.background = '#f5f3ff'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.background = '#f9fafb'; }}>
          <div style={{ width: 56, height: 56, borderRadius: 14, background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', boxShadow: '0 6px 20px rgba(139,92,246,0.3)' }}>
            <Plus size={28} color="white" />
          </div>
          <div style={{ fontSize: 15, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Add a Condition</div>
          <div style={{ fontSize: 13, color: '#9ca3af' }}>Click to add a filter — or skip to run on every trigger</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {conditions.map((c, i) => {
            const field = fields.find(f => f.value === c.field);
            const opts  = getOptions(field);
            return (
              <div key={i} style={{ background: 'white', borderRadius: 14, border: '2px solid #e5e7eb', padding: 16 }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = '#8b5cf6'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = '#e5e7eb'; }}>
                <div style={{ display: 'grid', gridTemplateColumns: '40px 1fr 1fr 1fr 44px', gap: 10, alignItems: 'center' }}>
                  {/* Number badge */}
                  <div style={{ width: 36, height: 36, borderRadius: 9, background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 14 }}>
                    {i + 1}
                  </div>

                  {/* Field */}
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Field</div>
                    <select style={SELECT_STYLE} value={c.field} onChange={e => update(i, { field: e.target.value, value: '' })} onFocus={onFocus} onBlur={onBlur}>
                      {fields.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>

                  {/* Operator */}
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Condition</div>
                    <select style={SELECT_STYLE} value={c.operator} onChange={e => update(i, { operator: e.target.value })} onFocus={onFocus} onBlur={onBlur}>
                      {OPERATORS.map(op => <option key={op.value} value={op.value}>{op.label}</option>)}
                    </select>
                  </div>

                  {/* Value */}
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>Value</div>
                    {field?.type === 'select' && opts.length > 0 ? (
                      <select style={SELECT_STYLE} value={c.value} onChange={e => update(i, { value: e.target.value })} onFocus={onFocus} onBlur={onBlur}>
                        <option value="">Select…</option>
                        {opts.map((o: any) => <option key={o.value || o} value={o.value || o}>{o.label || o}</option>)}
                      </select>
                    ) : (
                      <input
                        type={field?.type === 'number' ? 'number' : 'text'}
                        style={INPUT_STYLE}
                        value={c.value}
                        onChange={e => update(i, { value: e.target.value })}
                        placeholder="Value…"
                        onFocus={onFocus}
                        onBlur={onBlur}
                      />
                    )}
                  </div>

                  {/* Remove */}
                  <button type="button" onClick={() => remove(i)}
                    style={{ width: 44, height: 44, borderRadius: 10, border: 'none', background: '#fee2e2', cursor: 'pointer', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 20 }}
                    onMouseEnter={e => { e.currentTarget.style.background = '#fecaca'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = '#fee2e2'; }}>
                    <X size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          {/* Add condition */}
          <button type="button" onClick={add}
            style={{ padding: 14, border: '2px dashed #8b5cf6', borderRadius: 12, background: '#f5f3ff', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#7c3aed' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#ede9fe'; }}
            onMouseLeave={e => { e.currentTarget.style.background = '#f5f3ff'; }}>
            <Plus size={16} /> Add Another Condition
          </button>
        </div>
      )}

      {/* Preview */}
      {conditions.length > 0 && (
        <div style={{ padding: 20, background: 'linear-gradient(135deg,#f0fdf4,#dcfce7)', borderRadius: 14, border: '2px solid #bbf7d0' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', marginBottom: 10, letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Sparkles size={13} /> LIVE PREVIEW
          </div>
          <AutomationSummary triggerEvent={triggerEvent} conditions={conditions} mode="conditions-only" />
        </div>
      )}

      {/* Next */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 20, borderTop: '1px solid #e5e7eb' }}>
        <button type="button" className="crm-btn crm-btn-primary" onClick={onNext}
          style={{ padding: '12px 32px', fontSize: 14, fontWeight: 600, borderRadius: 12, background: 'linear-gradient(135deg,#8b5cf6,#7c3aed)', border: 'none', boxShadow: '0 4px 12px rgba(139,92,246,0.4)' }}>
          Continue to Actions →
        </button>
      </div>
    </div>
  );
}
