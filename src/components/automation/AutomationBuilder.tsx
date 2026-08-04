import { useState } from 'react';
import { Plus, Trash2, ChevronDown, ChevronRight, ArrowRight, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface AutomationBuilderProps {
  initialData?: {
    trigger_event?: string;
    conditions?: any[];
    actions?: any[];
  };
  onSave: (data: { trigger_event: string; conditions: any[]; actions: any[] }) => void;
  onCancel: () => void;
  isSaving?: boolean;
}

const TRIGGER_EVENTS = [
  { value: 'lead_created', label: 'Lead Created', icon: '👤' },
  { value: 'lead_updated', label: 'Lead Updated', icon: '✏️' },
  { value: 'lead_converted', label: 'Lead Converted', icon: '🔄' },
  { value: 'deal_created', label: 'Deal Created', icon: '💼' },
  { value: 'deal_updated', label: 'Deal Updated', icon: '✏️' },
  { value: 'deal_won', label: 'Deal Won', icon: '🎉' },
  { value: 'deal_lost', label: 'Deal Lost', icon: '❌' },
  { value: 'task_created', label: 'Task Created', icon: '📋' },
  { value: 'task_completed', label: 'Task Completed', icon: '✅' },
  { value: 'ticket_created', label: 'Ticket Created', icon: '🎫' },
  { value: 'ticket_updated', label: 'Ticket Updated', icon: '✏️' },
  { value: 'invoice_created', label: 'Invoice Created', icon: '📄' },
  { value: 'invoice_paid', label: 'Invoice Paid', icon: '💳' },
  { value: 'invoice_overdue', label: 'Invoice Overdue', icon: '⚠️' },
];

const CONDITION_FIELDS = [
  { field: 'status', label: 'Status', type: 'select', options: ['new', 'contacted', 'qualified', 'lost'] },
  { field: 'source', label: 'Source', type: 'select', options: ['website', 'referral', 'linkedin', 'cold_call', 'other'] },
  { field: 'estimated_value', label: 'Estimated Value', type: 'number' },
  { field: 'company', label: 'Company', type: 'text' },
  { field: 'title', label: 'Title', type: 'text' },
];

const CONDITION_OPERATORS = [
  { value: 'equals', label: 'Equals' },
  { value: 'not_equals', label: 'Not Equals' },
  { value: 'contains', label: 'Contains' },
  { value: 'greater_than', label: 'Greater Than' },
  { value: 'less_than', label: 'Less Than' },
  { value: 'is_empty', label: 'Is Empty' },
  { value: 'is_not_empty', label: 'Is Not Empty' },
];

const ACTION_TYPES = [
  { value: 'assign_owner', label: 'Assign Owner', icon: '👤', needs: ['user_id'] },
  { value: 'send_email', label: 'Send Email', icon: '📧', needs: ['template_id'] },
  { value: 'create_task', label: 'Create Task', icon: '📋', needs: ['title', 'due_date'] },
  { value: 'update_status', label: 'Update Status', icon: '🔄', needs: ['status'] },
  { value: 'add_tag', label: 'Add Tag', icon: '🏷️', needs: ['tag'] },
  { value: 'notify_user', label: 'Notify User', icon: '🔔', needs: ['user_id', 'message'] },
];

export function AutomationBuilder({ initialData, onSave, onCancel, isSaving = false }: AutomationBuilderProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [triggerEvent, setTriggerEvent] = useState(initialData?.trigger_event || '');
  const [conditions, setConditions] = useState<any[]>(initialData?.conditions || []);
  const [actions, setActions] = useState<any[]>(initialData?.actions || []);

  const handleAddCondition = () => {
    setConditions([...conditions, { field: '', operator: 'equals', value: '' }]);
  };

  const handleUpdateCondition = (index: number, field: string, value: any) => {
    const updated = [...conditions];
    updated[index] = { ...updated[index], [field]: value };
    setConditions(updated);
  };

  const handleRemoveCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const handleAddAction = () => {
    setActions([...actions, { type: '', params: {} }]);
  };

  const handleUpdateAction = (index: number, field: string, value: any) => {
    const updated = [...actions];
    if (field === 'type') {
      updated[index] = { type: value, params: {} };
    } else {
      updated[index] = { ...updated[index], params: { ...updated[index].params, [field]: value } };
    }
    setActions(updated);
  };

  const handleRemoveAction = (index: number) => {
    setActions(actions.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    if (!triggerEvent) {
      toast.error('Please select a trigger event');
      return;
    }

    if (actions.length === 0) {
      toast.error('Please add at least one action');
      return;
    }

    onSave({
      trigger_event: triggerEvent,
      conditions,
      actions,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Step Indicator */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[1, 2, 3].map((s) => (
          <div
            key={s}
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              background: step >= s ? '#2563eb' : '#e5e7eb',
            }}
          />
        ))}
      </div>

      {/* Step 1: Trigger */}
      {step === 1 && (
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Step 1: Choose Trigger</h3>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
            Select the event that will start this automation
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {TRIGGER_EVENTS.map((event) => (
              <div
                key={event.value}
                onClick={() => setTriggerEvent(event.value)}
                style={{
                  padding: 16,
                  borderRadius: 8,
                  border: `2px solid ${triggerEvent === event.value ? '#2563eb' : '#e5e7eb'}`,
                  background: triggerEvent === event.value ? '#eff6ff' : 'white',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                <div style={{ fontSize: 24, marginBottom: 8 }}>{event.icon}</div>
                <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{event.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 2: Conditions */}
      {step === 2 && (
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Step 2: Add Conditions (Optional)</h3>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
            Define when this automation should run based on field values
          </p>

          {conditions.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', border: '2px dashed #e5e7eb', borderRadius: 8, marginBottom: 16 }}>
              <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>No conditions added</p>
              <button className="crm-btn crm-btn-ghost" onClick={handleAddCondition}>
                <Plus size={14} /> Add Condition
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              {conditions.map((condition, index) => (
                <div key={index} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: 12, background: '#f9fafb', borderRadius: 6 }}>
                  <select
                    className="crm-filter-select"
                    style={{ flex: 1 }}
                    value={condition.field}
                    onChange={(e) => handleUpdateCondition(index, 'field', e.target.value)}
                  >
                    <option value="">Select field...</option>
                    {CONDITION_FIELDS.map((f) => (
                      <option key={f.field} value={f.field}>{f.label}</option>
                    ))}
                  </select>

                  <select
                    className="crm-filter-select"
                    style={{ width: 140 }}
                    value={condition.operator}
                    onChange={(e) => handleUpdateCondition(index, 'operator', e.target.value)}
                  >
                    {CONDITION_OPERATORS.map((op) => (
                      <option key={op.value} value={op.value}>{op.label}</option>
                    ))}
                  </select>

                  <input
                    className="crm-filter-input"
                    style={{ flex: 1 }}
                    placeholder="Value"
                    value={condition.value || ''}
                    onChange={(e) => handleUpdateCondition(index, 'value', e.target.value)}
                  />

                  <button
                    className="crm-btn crm-btn-ghost"
                    style={{ padding: '6px', color: '#dc2626' }}
                    onClick={() => handleRemoveCondition(index)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              <button className="crm-btn crm-btn-ghost" style={{ width: '100%' }} onClick={handleAddCondition}>
                <Plus size={14} /> Add Another Condition
              </button>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Actions */}
      {step === 3 && (
        <div>
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 16 }}>Step 3: Add Actions</h3>
          <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
            Define what should happen when this automation runs
          </p>

          {actions.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', border: '2px dashed #e5e7eb', borderRadius: 8, marginBottom: 16 }}>
              <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 12 }}>No actions added</p>
              <button className="crm-btn crm-btn-ghost" onClick={handleAddAction}>
                <Plus size={14} /> Add Action
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
              {actions.map((action, index) => {
                const actionType = ACTION_TYPES.find(t => t.value === action.type);
                return (
                  <div key={index} style={{ padding: 16, background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 12 }}>
                      <select
                        className="crm-filter-select"
                        style={{ flex: 1 }}
                        value={action.type}
                        onChange={(e) => handleUpdateAction(index, 'type', e.target.value)}
                      >
                        <option value="">Select action type...</option>
                        {ACTION_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.icon} {t.label}</option>
                        ))}
                      </select>

                      <button
                        className="crm-btn crm-btn-ghost"
                        style={{ padding: '6px', color: '#dc2626' }}
                        onClick={() => handleRemoveAction(index)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {actionType && actionType.needs.map((param) => (
                      <div key={param} style={{ marginBottom: 8 }}>
                        <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 4 }}>
                          {param.replace('_', ' ').toUpperCase()}
                        </label>
                        <input
                          className="crm-filter-input"
                          style={{ width: '100%' }}
                          placeholder={`Enter ${param}...`}
                          value={action.params[param] || ''}
                          onChange={(e) => handleUpdateAction(index, param, e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                );
              })}

              <button className="crm-btn crm-btn-ghost" style={{ width: '100%' }} onClick={handleAddAction}>
                <Plus size={14} /> Add Another Action
              </button>
            </div>
          )}
        </div>
      )}

      {/* Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 16, borderTop: '1px solid #e5e7eb' }}>
        <button className="crm-btn crm-btn-ghost" onClick={onCancel}>
          Cancel
        </button>

        <div style={{ display: 'flex', gap: 12 }}>
          {step > 1 && (
            <button className="crm-btn crm-btn-ghost" onClick={() => setStep((step - 1) as 1 | 2 | 3)}>
              Back
            </button>
          )}

          {step < 3 ? (
            <button
              className="crm-btn crm-btn-primary"
              onClick={() => setStep((step + 1) as 1 | 2 | 3)}
              disabled={step === 1 && !triggerEvent}
            >
              Next <ArrowRight size={14} style={{ marginLeft: 6 }} />
            </button>
          ) : (
            <button
              className="crm-btn crm-btn-primary"
              onClick={handleSave}
              disabled={isSaving}
            >
              {isSaving ? (
                <>
                  <Loader2 size={14} className="animate-spin" /> Saving...
                </>
              ) : (
                'Save Automation'
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
