import { TRIGGERS, LIVE_TRIGGERS } from '@/lib/automationConfig';
import { UserPlus, RefreshCw, UserCheck, Plus, TrendingUp, Trophy, CheckCircle, AlertCircle, Ticket, Clock, FileText, AlertTriangle, Check, Zap, Send } from 'lucide-react';

interface TriggerStepProps {
  name: string;
  triggerEvent: string;
  onNameChange: (name: string) => void;
  onTriggerEventChange: (event: string) => void;
  onNext: () => void;
}

const ICON_MAP: Record<string, any> = {
  UserPlus, RefreshCw, UserCheck, Plus, TrendingUp, Trophy, CheckCircle, AlertCircle, Ticket, Clock, FileText, AlertTriangle, Send,
};

const ENTITY_COLORS: Record<string, string> = {
  lead:      '#3b82f6',
  deal:      '#10b981',
  quotation: '#7c3aed',
  task:      '#f59e0b',
  ticket:    '#8b5cf6',
  invoice:   '#ec4899',
};

const ENTITY_GRADIENTS: Record<string, string> = {
  lead:      'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
  deal:      'linear-gradient(135deg, #10b981 0%, #059669 100%)',
  quotation: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)',
  task:      'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
  ticket:    'linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%)',
  invoice:   'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
};

export function TriggerStep({ name, triggerEvent, onNameChange, onTriggerEventChange, onNext }: TriggerStepProps) {
  const groupedTriggers: Record<string, any[]> = (TRIGGERS as any).reduce((acc: Record<string, any[]>, trigger: any) => {
    if (!acc[trigger.entity]) {
      acc[trigger.entity] = [];
    }
    acc[trigger.entity].push(trigger);
    return acc;
  }, {} as Record<string, any[]>);

  const isLive = (value: string) => LIVE_TRIGGERS.has(value);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      {/* Name Input with enhanced styling */}
      <div>
        <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#1f2937', marginBottom: 8, letterSpacing: 0.5 }}>
          AUTOMATION NAME
        </label>
        <div style={{ position: 'relative' }}>
          <input
            type="text"
            className="crm-filter-input"
            style={{ 
              width: '100%', 
              padding: '14px 16px',
              fontSize: 14,
              border: '2px solid #e5e7eb',
              borderRadius: 12,
              transition: 'all 0.2s',
              background: '#f9fafb',
            }}
            placeholder="e.g., Follow up on new leads"
            value={name}
            onChange={(e) => onNameChange(e.target.value)}
            onFocus={(e) => {
              e.target.style.borderColor = '#3b82f6';
              e.target.style.background = 'white';
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e5e7eb';
              e.target.style.background = '#f9fafb';
            }}
          />
          {name && (
            <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)' }}>
              <Check size={18} color="#10b981" />
            </div>
          )}
        </div>
      </div>

      {/* Trigger Selection with enhanced cards */}
      <div>
        <label style={{ display: 'block', fontSize: 14, fontWeight: 600, color: '#1f2937', marginBottom: 8, letterSpacing: 0.5 }}>
          WHEN SHOULD THIS AUTOMATION RUN?
        </label>
        
        {Object.entries(groupedTriggers).map(([entity, triggers]) => (
          <div key={entity} style={{ marginBottom: 32 }}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: 12, 
              marginBottom: 16,
              padding: '8px 0',
            }}>
              <div style={{ 
                width: 40, 
                height: 40, 
                borderRadius: 10, 
                background: ENTITY_GRADIENTS[entity],
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                boxShadow: `0 4px 12px ${ENTITY_COLORS[entity]}40`,
              }}>
                <Zap size={20} color="white" />
              </div>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#1f2937', textTransform: 'capitalize' }}>
                  {entity}
                </div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>
                  {triggers.length} trigger{triggers.length !== 1 ? 's' : ''} available
                </div>
              </div>
              <div style={{ flex: 1, height: 1, background: `linear-gradient(to right, ${ENTITY_COLORS[entity]}20, transparent)` }} />
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
              {triggers.map((trigger) => {
                const Icon = ICON_MAP[trigger.icon];
                const isSelected = triggerEvent === trigger.value;
                
                return (
                  <button
                    key={trigger.value}
                    type="button"
                    onClick={() => onTriggerEventChange(trigger.value)}
                    style={{
                      position: 'relative',
                      padding: 20,
                      border: isSelected ? `2px solid ${ENTITY_COLORS[entity]}` : '2px solid #e5e7eb',
                      borderRadius: 16,
                      background: isSelected ? `${ENTITY_COLORS[entity]}08` : 'white',
                      cursor: 'pointer',
                      textAlign: 'left',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 12,
                      transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                      boxShadow: isSelected 
                        ? `0 8px 24px ${ENTITY_COLORS[entity]}30` 
                        : '0 2px 8px rgba(0, 0, 0, 0.04)',
                      transform: isSelected ? 'translateY(-2px)' : 'translateY(0)',
                    }}
                    onMouseEnter={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = ENTITY_COLORS[entity];
                        e.currentTarget.style.transform = 'translateY(-2px)';
                        e.currentTarget.style.boxShadow = `0 8px 24px ${ENTITY_COLORS[entity]}20`;
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!isSelected) {
                        e.currentTarget.style.borderColor = '#e5e7eb';
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.04)';
                      }
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ 
                        width: 44, 
                        height: 44, 
                        borderRadius: 12, 
                        background: isSelected ? ENTITY_GRADIENTS[entity] : '#f3f4f6',
                        display: 'flex', 
                        alignItems: 'center', 
                        justifyContent: 'center',
                        transition: 'all 0.3s',
                      }}>
                        <Icon size={22} color={isSelected ? 'white' : '#6b7280'} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 14, fontWeight: 600, color: '#111827', lineHeight: 1.3 }}>
                          {trigger.label}
                        </div>
                      </div>
                      {isSelected && (
                        <div style={{ 
                          width: 28, 
                          height: 28, 
                          borderRadius: '50%', 
                          background: ENTITY_GRADIENTS[entity],
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          animation: 'pulse 2s infinite',
                        }}>
                          <Check size={16} color="white" />
                        </div>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: '#6b7280', paddingLeft: 56 }}>
                      Fires when a {entity} is {trigger.label.toLowerCase().replace(entity, '').trim()}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Next Button with enhanced styling */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 24, borderTop: '1px solid #e5e7eb' }}>
        <button
          className="crm-btn crm-btn-primary"
          onClick={onNext}
          disabled={!name.trim() || !triggerEvent}
          style={{
            padding: '14px 32px',
            fontSize: 14,
            fontWeight: 600,
            borderRadius: 12,
            background: !name.trim() || !triggerEvent ? '#d1d5db' : 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
            border: 'none',
            cursor: !name.trim() || !triggerEvent ? 'not-allowed' : 'pointer',
            transition: 'all 0.3s',
            boxShadow: !name.trim() || !triggerEvent ? 'none' : '0 4px 12px rgba(59, 130, 246, 0.4)',
          }}
          onMouseEnter={(e) => {
            if (name.trim() && triggerEvent) {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 8px 20px rgba(59, 130, 246, 0.5)';
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.4)';
          }}
        >
          Continue to Conditions →
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      `}</style>
    </div>
  );
}
