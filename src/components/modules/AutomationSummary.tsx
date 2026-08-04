import { TRIGGERS, ENTITY_FIELDS, OPERATORS, ACTION_TYPES } from '@/lib/automationConfig';
import { Zap, Filter, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';

interface Condition {
  field: string;
  operator: string;
  value: string;
}

interface ActionConfig {
  type: string;
  [key: string]: any;
}

interface AutomationSummaryProps {
  triggerEvent: string;
  conditions?: Condition[];
  actions?: ActionConfig[];
  mode?: 'full' | 'conditions-only';
}

export function AutomationSummary({ triggerEvent, conditions = [], actions = [], mode = 'full' }: AutomationSummaryProps) {
  const trigger = TRIGGERS.find(t => t.value === triggerEvent);
  const triggerLabel = trigger?.label || triggerEvent;

  const getConditionText = (condition: Condition): string => {
    const field = ENTITY_FIELDS[trigger?.entity || 'lead']?.find(f => f.value === condition.field);
    const fieldLabel = field?.label || condition.field;
    const operator = OPERATORS.find(o => o.value === condition.operator)?.label || condition.operator;
    return `${fieldLabel} ${operator} '${condition.value}'`;
  };

  const getActionText = (action: ActionConfig): string => {
    if (action.type === 'send_email') {
      return `Send email${action.template_id ? ' using template' : ''}`;
    }
    if (action.type === 'notify_user' || action.type === 'notify_manager') {
      return `Notify user${action.message ? `: "${action.message}"` : ''}`;
    }
    if (action.type === 'create_task') {
      return `Create task '${action.title || 'Untitled'}'`;
    }
    const actionType = ACTION_TYPES.find(a => a.value === action.type);
    return actionType?.label || action.type;
  };

  const conditionsText = conditions.length > 0
    ? ` AND ${conditions.map(getConditionText).join(' AND ')}`
    : '';

  const actionsText = mode === 'full' && actions.length > 0
    ? ` → ${actions.map(getActionText).join(', and ')}`
    : '';

  return (
    <div style={{ fontSize: 14, lineHeight: 1.6, color: '#374151' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div style={{ 
          width: 36, 
          height: 36, 
          borderRadius: 10, 
          background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          boxShadow: '0 2px 8px rgba(59, 130, 246, 0.3)',
        }}>
          <Zap size={18} color="white" />
        </div>
        <div>
          <span style={{ fontWeight: 600, color: '#111827' }}>When a </span>
          <span style={{ fontWeight: 700, color: '#2563eb' }}>{triggerLabel}</span>
          <span style={{ fontWeight: 600 }}>{conditionsText}</span>
        </div>
      </div>

      {mode === 'full' && actions.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingLeft: 48 }}>
          <div style={{ 
            width: 32, 
            height: 32, 
            borderRadius: 8, 
            background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
          }}>
            <Sparkles size={16} color="white" />
          </div>
          <div style={{ flex: 1 }}>
            <span style={{ fontWeight: 600, color: '#111827', marginRight: 8 }}>Then</span>
            <span style={{ fontWeight: 500, color: '#374151' }}>{actionsText.replace('→ ', '')}</span>
          </div>
        </div>
      )}
    </div>
  );
}
