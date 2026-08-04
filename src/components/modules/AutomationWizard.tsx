import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, ChevronRight, Check, Zap } from 'lucide-react';
import { TriggerStep } from '../automation/TriggerStep';
import { ConditionsStep } from '../automation/ConditionsStep';
import { ActionsStep } from '../automation/ActionsStep';
import { LIVE_TRIGGERS } from '@/lib/automationConfig';
import { useCreateAutomation, useUpdateAutomation } from '@/hooks/useAutomations';
import { toast } from 'sonner';

interface AutomationRule {
  id: string;
  name: string;
  trigger_event: string;
  conditions: any;
  actions: any[];
  is_active: boolean;
  version: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  initialData?: AutomationRule;
}

const STEPS = [
  { n: 1, label: 'Trigger',    desc: 'When does this fire?' },
  { n: 2, label: 'Conditions', desc: 'Filter criteria'       },
  { n: 3, label: 'Actions',    desc: 'What should happen?'   },
];

export function AutomationWizard({ isOpen, onClose, mode, initialData }: Props) {
  const [step,          setStep]          = useState<1 | 2 | 3>(1);
  const [name,          setName]          = useState('');
  const [triggerEvent,  setTriggerEvent]  = useState('');
  const [conditions,    setConditions]    = useState<{ field: string; operator: string; value: string }[]>([]);
  const [actions,       setActions]       = useState<any[]>([]);
  const [isActive,      setIsActive]      = useState(true);

  const createAuto = useCreateAutomation();
  const updateAuto = useUpdateAutomation();
  const saving     = createAuto.isPending || updateAuto.isPending;

  // Reset when opened
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setName(initialData?.name ?? '');
    setTriggerEvent(initialData?.trigger_event ?? '');
    setConditions(
      initialData?.conditions && typeof initialData.conditions === 'object'
        ? Object.entries(initialData.conditions).map(([field, value]: any) => ({ field, operator: 'equals', value: String(value) }))
        : []
    );
    setActions(initialData?.actions ?? []);
    setIsActive(initialData?.is_active ?? true);
  }, [isOpen, initialData]);

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Automation name is required'); setStep(1); return; }
    if (!triggerEvent)  { toast.error('Please select a trigger');    setStep(1); return; }
    if (!actions.length){ toast.error('Add at least one action');     setStep(3); return; }

    const payload = {
      name: name.trim(),
      trigger_event: triggerEvent,
      conditions: conditions.reduce((acc, c) => ({ ...acc, [c.field]: c.value }), {} as Record<string, string>),
      actions: actions.map(a => ({ ...a })),
      is_active: isActive,
    };

    try {
      if (mode === 'create') {
        await createAuto.mutateAsync(payload);
        toast.success('Automation created!');
      } else {
        await updateAuto.mutateAsync({ id: initialData!.id, data: payload, version: initialData!.version });
        toast.success('Automation updated!');
      }
      onClose();
    } catch {
      toast.error(mode === 'create' ? 'Failed to create automation' : 'Failed to update automation');
    }
  };

  if (!isOpen) return null;

  const isTriggerLive = LIVE_TRIGGERS.has(triggerEvent);
  const progress      = (step / 3) * 100;

  return createPortal(
    <div style={{ position: 'fixed', inset: 0, zIndex: 9998, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px 16px' }}>
      {/* Backdrop */}
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(3px)' }} onClick={onClose} />

      {/* Panel */}
      <div style={{ position: 'relative', background: 'white', borderRadius: 20, width: '100%', maxWidth: 680, maxHeight: '92vh', overflow: 'hidden', display: 'flex', flexDirection: 'column', boxShadow: '0 28px 60px rgba(0,0,0,0.28)', animation: 'slideUp 0.28s ease-out' }}>

        {/* ── Header ──────────────────────────────────────────── */}
        <div style={{ padding: '22px 28px', borderBottom: '1px solid #f0f0f0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'linear-gradient(135deg, #fafafa 0%, #f5f5f5 100%)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg,#2563eb,#3b82f6)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 10px rgba(37,99,235,0.35)' }}>
              <Zap size={18} color="white" />
            </div>
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: '#111827', margin: 0 }}>
                {mode === 'create' ? 'Create Automation' : 'Edit Automation'}
              </h2>
              <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>Step {step} of 3 — {STEPS[step - 1].label}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', transition: 'all 0.15s' }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f3f4f6'; e.currentTarget.style.color = '#374151'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9ca3af'; }}>
            <X size={18} />
          </button>
        </div>

        {/* ── Step indicator ──────────────────────────────────── */}
        <div style={{ padding: '14px 28px', background: '#f9fafb', borderBottom: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 0, marginBottom: 10 }}>
            {STEPS.map((s, idx) => (
              <div key={s.n} style={{ display: 'flex', alignItems: 'center', flex: idx < STEPS.length - 1 ? 1 : 0 }}>
                <button
                  onClick={() => { if (s.n < step || (s.n === 2 && triggerEvent)) setStep(s.n as 1 | 2 | 3); }}
                  style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '5px 8px', borderRadius: 8, background: 'none', border: 'none', cursor: s.n <= step ? 'pointer' : 'default', transition: 'all 0.15s' }}
                >
                  <div style={{ width: 26, height: 26, borderRadius: '50%', background: step > s.n ? '#10b981' : step === s.n ? '#2563eb' : '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s' }}>
                    {step > s.n ? <Check size={13} color="white" /> : <span style={{ fontSize: 12, fontWeight: 700, color: step === s.n ? 'white' : '#9ca3af' }}>{s.n}</span>}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: step === s.n ? 700 : 500, color: step === s.n ? '#111827' : '#6b7280', whiteSpace: 'nowrap' }}>{s.label}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div style={{ flex: 1, height: 2, background: step > s.n ? '#10b981' : '#e5e7eb', transition: 'background 0.3s', margin: '0 6px' }} />
                )}
              </div>
            ))}
          </div>
          <div style={{ height: 5, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${progress}%`, background: 'linear-gradient(90deg,#10b981,#2563eb)', borderRadius: 3, transition: 'width 0.35s ease' }} />
          </div>
        </div>

        {/* ── Step content ────────────────────────────────────── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 28px 24px' }}>
          {step === 1 && (
            <TriggerStep name={name} triggerEvent={triggerEvent} onNameChange={setName} onTriggerEventChange={setTriggerEvent} onNext={() => setStep(2)} />
          )}
          {step === 2 && (
            <ConditionsStep triggerEvent={triggerEvent} conditions={conditions} onConditionsChange={setConditions} onNext={() => setStep(3)} onSkip={() => setStep(3)} />
          )}
          {step === 3 && (
            <ActionsStep triggerEvent={triggerEvent} conditions={conditions} actions={actions} onActionsChange={setActions} onSave={handleSave} isActive={isActive} onIsActiveChange={setIsActive} isTriggerLive={isTriggerLive} />
          )}
        </div>

        {/* ── Footer ──────────────────────────────────────────── */}
        {step < 3 && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid #e5e7eb', background: '#f9fafb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={() => step > 1 && setStep((step - 1) as 1 | 2 | 3)} className="crm-btn crm-btn-ghost" disabled={step === 1} style={{ gap: 6, opacity: step === 1 ? 0.4 : 1 }}>
              ← Back
            </button>
            <button
              onClick={() => {
                if (step === 1 && !name.trim()) return toast.error('Please enter a name');
                if (step === 1 && !triggerEvent) return toast.error('Please select a trigger');
                setStep((step + 1) as 1 | 2 | 3);
              }}
              className="crm-btn crm-btn-primary"
              style={{ gap: 6 }}
            >
              {step === 2 ? 'Continue to Actions' : 'Continue'} <ChevronRight size={15} />
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(24px) scale(0.98); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
      `}</style>
    </div>,
    document.body
  );
}
