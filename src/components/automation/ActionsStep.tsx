import { useState } from 'react';
import { Plus, X, Mail, Bell, CheckCircle2, AlertCircle, ChevronDown, User, Sparkles } from 'lucide-react';
import { AutomationSummary } from '@/components/modules/AutomationSummary';
import { useEmailTemplates } from '@/hooks/useEmails';
import { useUsers } from '@/hooks/useUsers';
import { LIVE_TRIGGERS } from '@/lib/automationConfig';

interface ActionConfig { type: string; [key: string]: any; }

interface Props {
  triggerEvent: string;
  conditions: any[];
  actions: ActionConfig[];
  onActionsChange: (actions: ActionConfig[]) => void;
  onSave: () => void;
  isActive: boolean;
  onIsActiveChange: (v: boolean) => void;
  isTriggerLive: boolean;
}

const TEMPLATE_AUDIENCE: Record<string, 'Customer' | 'Internal'> = {
  'Welcome New Lead':             'Customer',
  'Lead Assigned':                'Internal',
  'Lead Re-engagement':           'Customer',
  'Follow-Up After Meeting':      'Customer',
  'Deal Created':                 'Internal',
  'Deal Won — Confirmation':      'Customer',
  'Quotation Sent':               'Customer',
  'Quotation Accepted':           'Internal',
  'Invoice Sent':                 'Customer',
  'Invoice Due Reminder':         'Customer',
  'Invoice Payment Confirmation': 'Customer',
  'Support Ticket Opened':        'Customer',
  'Ticket Resolved':              'Customer',
  'Task Reminder':                'Internal',
};

const RECIPIENT_OPTIONS = [
  { value: 'email',              label: 'Customer Email',      desc: 'Sends to the customer/lead who triggered the event' },
  { value: 'owner_email',        label: 'Owner Email',         desc: 'Sends to the person who owns this record' },
  { value: 'assigned_to_email',  label: 'Assigned To Email',   desc: 'Sends to the person assigned to this entity' },
  { value: 'custom',             label: 'Custom Email',        desc: 'Type a specific email address' },
];

const TEMPLATE_VARS_HELP = [
  { key: '{{first_name}}', desc: 'Contact first name' },
  { key: '{{last_name}}',  desc: 'Contact last name' },
  { key: '{{company}}',    desc: 'Company name' },
  { key: '{{amount}}',     desc: 'Deal/invoice amount' },
];

function InputRow({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: hint ? 2 : 8 }}>{label}</label>
      {hint && <div style={{ fontSize: 11, color: '#9ca3af', marginBottom: 8 }}>{hint}</div>}
      {children}
    </div>
  );
}

function SendEmailConfig({ action, index, templates, onUpdate }: { action: ActionConfig; index: number; templates: any[]; onUpdate: (u: Partial<ActionConfig>) => void }) {
  const recipient = RECIPIENT_OPTIONS.find(r => r.value === (action.to_field || 'email')) || RECIPIENT_OPTIONS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Template */}
      <InputRow label="Email Template" hint="Select from your saved templates">
        {templates.length === 0 ? (
          <div style={{ padding: '12px 14px', background: '#fef3c7', borderRadius: 10, fontSize: 13, color: '#92400e', border: '1px solid #fcd34d' }}>
            No templates found — go to <strong>Emails → Templates → Load Defaults</strong> to add them.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {/* Group by audience */}
            {(['Customer', 'Internal'] as const).map(audience => {
              const group = templates.filter((t: any) => {
                const mappedAudience = TEMPLATE_AUDIENCE[t.name] || (t.audience === 'customer' ? 'Customer' : t.audience === 'internal' ? 'Internal' : '');
                return mappedAudience === audience;
              });
              if (group.length === 0) return null;
              return (
                <div key={audience}>
                  <div style={{ fontSize: 10, fontWeight: 700, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 6, marginTop: 4 }}>
                    {audience === 'Customer' ? '📤 Customer Templates' : '🏢 Internal Team Templates'}
                  </div>
                  {group.map((t: any) => {
                    const isSelected = action.template_id === t.id;
                    const aud = TEMPLATE_AUDIENCE[t.name] || (t.audience === 'customer' ? 'Customer' : t.audience === 'internal' ? 'Internal' : '');
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onUpdate({ template_id: t.id })}
                        style={{
                          width: '100%', textAlign: 'left', padding: '10px 14px',
                          border: `2px solid ${isSelected ? '#2563eb' : '#e5e7eb'}`,
                          borderRadius: 9, background: isSelected ? '#eff6ff' : 'white',
                          cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          gap: 10, marginBottom: 4, transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => { if (!isSelected) { e.currentTarget.style.borderColor = '#93c5fd'; e.currentTarget.style.background = '#f8faff'; } }}
                        onMouseLeave={e => { if (!isSelected) { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = 'white'; } }}
                      >
                        <div>
                          <div style={{ fontSize: 13, fontWeight: isSelected ? 700 : 500, color: '#111827' }}>{t.name}</div>
                          <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 340 }}>{t.subject}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 4, background: aud === 'Customer' ? '#dbeafe' : '#f3e8ff', color: aud === 'Customer' ? '#1e40af' : '#6b21a8' }}>
                            {aud ?? ''}
                          </span>
                          {isSelected && <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: 'white', fontSize: 11, fontWeight: 900 }}>✓</span></div>}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })}
            {/* Templates with no audience mapping */}
            {templates.filter((t: any) => !TEMPLATE_AUDIENCE[t.name]).map((t: any) => {
              const isSelected = action.template_id === t.id;
              return (
                <button key={t.id} type="button" onClick={() => onUpdate({ template_id: t.id })}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 14px', border: `2px solid ${isSelected ? '#2563eb' : '#e5e7eb'}`, borderRadius: 9, background: isSelected ? '#eff6ff' : 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 4 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 500, color: '#111827' }}>{t.name}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{t.subject}</div>
                  </div>
                  {isSelected && <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><span style={{ color: 'white', fontSize: 11, fontWeight: 900 }}>✓</span></div>}
                </button>
              );
            })}
          </div>
        )}
        {/* Show selected template name as summary */}
        {action.template_id && templates.find((t: any) => t.id === action.template_id) && (
          <div style={{ marginTop: 8, padding: '8px 12px', background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, fontSize: 12, color: '#065f46', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 14 }}>✓</span>
            Selected: <strong>{templates.find((t: any) => t.id === action.template_id)?.name}</strong>
          </div>
        )}
      </InputRow>

      {/* Recipient */}
      <InputRow label="Send Email To" hint="Who should receive this email?">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {RECIPIENT_OPTIONS.map(opt => (
            <label key={opt.value} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', border: `2px solid ${(action.to_field || 'email') === opt.value ? '#2563eb' : '#e5e7eb'}`, borderRadius: 10, cursor: 'pointer', background: (action.to_field || 'email') === opt.value ? '#eff6ff' : 'white', transition: 'all 0.15s' }}>
              <input type="radio" name={`to_field_${index}`} value={opt.value} checked={(action.to_field || 'email') === opt.value} onChange={() => onUpdate({ to_field: opt.value, custom_email: opt.value !== 'custom' ? '' : action.custom_email })} style={{ marginTop: 2, accentColor: '#2563eb' }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: '#111827' }}>{opt.label}</div>
                <div style={{ fontSize: 12, color: '#6b7280' }}>{opt.desc}</div>
              </div>
            </label>
          ))}
        </div>
        {(action.to_field === 'custom') && (
          <input
            className="crm-filter-input"
            style={{ width: '100%', marginTop: 8, padding: '10px 14px', fontSize: 14, border: '2px solid #2563eb', borderRadius: 10 }}
            value={action.custom_email || ''}
            onChange={e => onUpdate({ custom_email: e.target.value })}
            placeholder="partner@external.com"
          />
        )}
      </InputRow>

      {/* Template vars */}
      <InputRow label="Template Variables" hint="Placeholders filled with real data at send time">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {TEMPLATE_VARS_HELP.map(v => (
            <span key={v.key} style={{ fontSize: 11, padding: '3px 8px', background: '#f3f4f6', borderRadius: 6, color: '#374151', fontFamily: 'monospace', cursor: 'default' }} title={v.desc}>{v.key}</span>
          ))}
        </div>
        <textarea
          style={{ width: '100%', minHeight: 80, border: '2px solid #e5e7eb', borderRadius: 10, padding: '10px 14px', fontSize: 12, fontFamily: 'monospace', resize: 'vertical', background: '#f9fafb' }}
          value={typeof action.template_vars === 'object' ? JSON.stringify(action.template_vars, null, 2) : '{}'}
          onChange={e => { try { onUpdate({ template_vars: JSON.parse(e.target.value) }); } catch {} }}
          placeholder={'{\n  "first_name": "{{first_name}}",\n  "amount": "{{amount}}"\n}'}
        />
      </InputRow>
    </div>
  );
}

function NotifyUserConfig({ action, index, users, onUpdate }: { action: ActionConfig; index: number; users: any[]; onUpdate: (u: Partial<ActionConfig>) => void }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* User picker */}
      <InputRow label="Notify User" hint="Select a team member to notify">
        {users.length === 0 ? (
          <div style={{ fontSize: 12, color: '#6b7280', padding: '10px 14px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>No team members found.</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {users.map((u: any) => {
              const isSelected = action.manager_id === u.id;
              const initials = `${u.first_name?.[0] ?? ''}${u.last_name?.[0] ?? ''}`.toUpperCase();
              return (
                <button key={u.id} type="button" onClick={() => onUpdate({ manager_id: u.id })}
                  style={{ width: '100%', textAlign: 'left', padding: '10px 14px', border: `2px solid ${isSelected ? '#d97706' : '#e5e7eb'}`, borderRadius: 9, background: isSelected ? '#fffbeb' : 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12, transition: 'all 0.15s' }}
                  onMouseEnter={e => { if (!isSelected) { e.currentTarget.style.borderColor = '#fcd34d'; e.currentTarget.style.background = '#fffbeb'; } }}
                  onMouseLeave={e => { if (!isSelected) { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.background = 'white'; } }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: isSelected ? '#f59e0b' : '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: isSelected ? 'white' : '#6b7280', flexShrink: 0 }}>
                    {initials || '?'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: isSelected ? 700 : 500, color: '#111827' }}>{u.first_name} {u.last_name}</div>
                    <div style={{ fontSize: 11, color: '#9ca3af' }}>{u.email}</div>
                  </div>
                  {isSelected && <div style={{ width: 18, height: 18, borderRadius: '50%', background: '#f59e0b', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><span style={{ color: 'white', fontSize: 11, fontWeight: 900 }}>✓</span></div>}
                </button>
              );
            })}
          </div>
        )}
      </InputRow>

      {/* Message */}
      <InputRow label="Notification Message" hint='What should the notification say? Use {{field}} for dynamic values'>
        <textarea
          style={{ width: '100%', minHeight: 80, border: '2px solid #e5e7eb', borderRadius: 10, padding: '10px 14px', fontSize: 14, resize: 'vertical', background: '#f9fafb' }}
          value={action.message || ''}
          onChange={e => onUpdate({ message: e.target.value })}
          placeholder="High-value deal moved to negotiation stage"
        />
      </InputRow>

      {/* Action URL */}
      <InputRow label="Action URL (Optional)" hint="Link to the relevant page for this notification">
        <input
          className="crm-filter-input"
          style={{ width: '100%', padding: '10px 14px', fontSize: 14, border: '2px solid #e5e7eb', borderRadius: 10, background: '#f9fafb' }}
          value={action.action_url || ''}
          onChange={e => onUpdate({ action_url: e.target.value })}
          placeholder="/deals/{{deal_id}}"
        />
      </InputRow>
    </div>
  );
}

const ACTION_DEFS = [
  {
    value: 'send_email',
    label: 'Send Email',
    desc: 'Send a templated email to a recipient',
    icon: <Mail size={20} color="white" />,
    gradient: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
    border: '#2563eb',
    bg: '#eff6ff',
  },
  {
    value: 'notify_user',
    label: 'Notify User',
    desc: 'Send an in-app notification to a team member',
    icon: <Bell size={20} color="white" />,
    gradient: 'linear-gradient(135deg, #d97706 0%, #f59e0b 100%)',
    border: '#d97706',
    bg: '#fffbeb',
  },
];

export function ActionsStep({ triggerEvent, conditions, actions, onActionsChange, onSave, isActive, onIsActiveChange, isTriggerLive }: Props) {
  const [showPicker, setShowPicker] = useState(false);
  const { data: templatesData } = useEmailTemplates();
  const { data: usersData } = useUsers();
  const templates = templatesData?.data ?? [];
  const users = (usersData?.data ?? []) as any[];

  const addAction = (type: string) => {
    const base: ActionConfig = { type };
    if (type === 'send_email')  { base.template_id = ''; base.to_field = 'email'; base.template_vars = {}; base.custom_email = ''; }
    if (type === 'notify_user') { base.manager_id = ''; base.message = ''; base.action_url = ''; }
    onActionsChange([...actions, base]);
    setShowPicker(false);
  };

  const update = (index: number, updates: Partial<ActionConfig>) => {
    onActionsChange(actions.map((a, i) => i === index ? { ...a, ...updates } : a));
  };

  const remove = (index: number) => onActionsChange(actions.filter((_, i) => i !== index));

  const canSave = actions.length > 0 && actions.every(a => {
    if (a.type === 'send_email')  return !!a.template_id;
    if (a.type === 'notify_user') return !!a.manager_id && !!a.message;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div>
        <h3 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>Configure Actions</h3>
        <p style={{ fontSize: 13, color: '#6b7280', margin: '4px 0 0' }}>What should happen when this automation fires?</p>
      </div>

      {/* Action picker */}
      {(actions.length === 0 || showPicker) && (
        <div style={{ padding: 20, background: '#f9fafb', borderRadius: 12, border: '2px dashed #d1d5db' }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 14 }}>
            {actions.length === 0 ? 'Choose an action to add:' : 'Add another action:'}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {ACTION_DEFS.map(def => (
              <button
                key={def.value}
                type="button"
                onClick={() => addAction(def.value)}
                style={{ padding: 16, border: `2px solid ${def.border}20`, borderRadius: 12, background: def.bg, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = def.border; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = `${def.border}20`; e.currentTarget.style.transform = 'translateY(0)'; }}
              >
                <div style={{ width: 44, height: 44, borderRadius: 12, background: def.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: `0 4px 12px ${def.border}40` }}>
                  {def.icon}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{def.label}</div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{def.desc}</div>
                </div>
              </button>
            ))}
          </div>
          {actions.length > 0 && showPicker && (
            <button onClick={() => setShowPicker(false)} style={{ marginTop: 10, fontSize: 12, color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
          )}
        </div>
      )}

      {/* Configured actions */}
      {actions.map((action, idx) => {
        const def = ACTION_DEFS.find(d => d.value === action.type);
        if (!def) return null;
        return (
          <div key={idx} style={{ background: 'white', borderRadius: 12, border: `2px solid ${def.border}30`, overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', background: def.bg, borderBottom: `1px solid ${def.border}20`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 36, height: 36, borderRadius: 10, background: def.gradient, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 3px 8px ${def.border}40` }}>
                  {def.icon}
                </div>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#111827' }}>{def.label}</div>
                  <div style={{ fontSize: 11, color: '#6b7280' }}>Action {idx + 1}</div>
                </div>
              </div>
              <button type="button" onClick={() => remove(idx)} style={{ padding: '6px 10px', background: '#fee2e2', border: 'none', borderRadius: 8, cursor: 'pointer', color: '#dc2626', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                <X size={13} /> Remove
              </button>
            </div>
            <div style={{ padding: 20 }}>
              {action.type === 'send_email' && <SendEmailConfig action={action} index={idx} templates={templates} onUpdate={u => update(idx, u)} />}
              {action.type === 'notify_user' && <NotifyUserConfig action={action} index={idx} users={users} onUpdate={u => update(idx, u)} />}
            </div>
          </div>
        );
      })}

      {/* Add more button */}
      {actions.length > 0 && !showPicker && (
        <button type="button" onClick={() => setShowPicker(true)} style={{ padding: 12, border: '2px dashed #d1d5db', borderRadius: 10, background: 'white', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: '#6b7280', transition: 'all 0.2s' }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.color = '#2563eb'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = '#d1d5db'; e.currentTarget.style.color = '#6b7280'; }}>
          <Plus size={16} /> Add Another Action
        </button>
      )}

      {/* Preview + Save */}
      {actions.length > 0 && (
        <>
          <div style={{ padding: 20, background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)', borderRadius: 12, border: '1px solid #bbf7d0' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#166534', marginBottom: 10, letterSpacing: 0.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={13} /> LIVE PREVIEW
            </div>
            <AutomationSummary triggerEvent={triggerEvent} conditions={conditions} actions={actions} mode="full" />
          </div>

          <div style={{ padding: 18, background: '#f9fafb', borderRadius: 12, border: '1px solid #e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600, color: '#374151' }}>
              <input type="checkbox" checked={isActive} onChange={e => onIsActiveChange(e.target.checked)} style={{ width: 18, height: 18, accentColor: '#2563eb' }} />
              Activate immediately after saving
            </label>
            {!isTriggerLive && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#92400e', background: '#fef3c7', padding: '6px 12px', borderRadius: 8 }}>
                <AlertCircle size={13} /> Trigger not yet live on server
              </div>
            )}
            <button className="crm-btn crm-btn-primary" onClick={onSave} disabled={!canSave} style={{ padding: '11px 28px', fontSize: 14, fontWeight: 600, borderRadius: 10, gap: 8, opacity: canSave ? 1 : 0.5 }}>
              <CheckCircle2 size={15} /> Save Automation
            </button>
          </div>
        </>
      )}
    </div>
  );
}
