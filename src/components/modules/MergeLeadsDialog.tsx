import { useState } from 'react';
import { GitMerge, X, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { useLead } from '@/hooks/useLeads';
import { useMergeLeads } from '@/hooks/useLeads';
import { toast } from 'sonner';
import type { LeadResponse } from '@/types/lead';

interface MergeLeadsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sourceLeadId: string;
  targetLeadId: string;
}

const LEAD_FIELDS = [
  { key: 'first_name', label: 'First Name' },
  { key: 'last_name', label: 'Last Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'company_name', label: 'Company' },
  { key: 'status', label: 'Status' },
  { key: 'source', label: 'Source' },
  { key: 'score', label: 'Lead Score' },
] as const satisfies ReadonlyArray<{ key: keyof LeadResponse; label: string }>;

export function MergeLeadsDialog({ isOpen, onClose, sourceLeadId, targetLeadId }: MergeLeadsDialogProps) {
  const [fieldSelections, setFieldSelections] = useState<Record<string, 'source' | 'target'>>({});
  const [isMerging, setIsMerging] = useState(false);

  const { data: sourceLead, isLoading: sourceLoading } = useLead(sourceLeadId);
  const { data: targetLead, isLoading: targetLoading } = useLead(targetLeadId);
  const mergeLeads = useMergeLeads();

  const handleFieldSelect = (field: string, selection: 'source' | 'target') => {
    setFieldSelections(prev => ({ ...prev, [field]: selection }));
  };

  const handleMerge = async () => {
    if (!sourceLead || !targetLead) return;
    
    setIsMerging(true);
    try {
      await mergeLeads.mutateAsync({ 
        sourceLeadId, 
        targetLeadId,
      });

      toast.success('Leads merged successfully');
      onClose();
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to merge leads');
    } finally {
      setIsMerging(false);
    }
  };

  const handleAutoSelect = () => {
    const autoSelections: Record<string, 'source' | 'target'> = {};
    LEAD_FIELDS.forEach(({ key }) => {
      const sourceValue = sourceLead?.[key];
      const targetValue = targetLead?.[key];
      
      // Prefer non-null values
      if (sourceValue && !targetValue) {
        autoSelections[key] = 'source';
      } else if (targetValue && !sourceValue) {
        autoSelections[key] = 'target';
      } else {
        // Prefer longer/more complete values
        autoSelections[key] = String(sourceValue || '').length > String(targetValue || '').length ? 'source' : 'target';
      }
    });
    setFieldSelections(autoSelections);
  };

  const formatValue = (value: any, fieldKey: string) => {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'number') {
      if (fieldKey === 'score') return `${value}/100`;
      return value.toString();
    }
    return value;
  };

  if (!isOpen) return null;

  const isLoading = sourceLoading || targetLoading;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={onClose} />
      <div style={{
        position: 'relative',
        width: 900,
        maxWidth: '95%',
        background: 'white',
        borderRadius: 12,
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
      }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #e5e7eb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <GitMerge size={20} color="#2563eb" />
            <div>
              <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Merge Leads</h2>
              <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>
                Choose which values to keep from each lead
              </p>
            </div>
          </div>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 24 }}>
          {isLoading ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <Loader2 size={18} className="animate-spin" /> Loading leads...
            </div>
          ) : !sourceLead || !targetLead ? (
            <div style={{ padding: 48, textAlign: 'center', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              <AlertCircle size={18} /> Failed to load leads
            </div>
          ) : (
            <>
              {/* Lead Headers */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 60px 1fr', gap: 16, marginBottom: 24 }}>
                <div style={{ padding: 16, background: '#f0f9ff', borderRadius: 8, border: '2px solid #2563eb' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#2563eb', marginBottom: 4 }}>SOURCE</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                    {sourceLead.first_name} {sourceLead.last_name}
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{sourceLead.email}</div>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                    {sourceLead.company_name || 'No company'}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <GitMerge size={24} color="#6b7280" />
                </div>
                <div style={{ padding: 16, background: '#f0fdf4', borderRadius: 8, border: '2px solid #16a34a' }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: '#16a34a', marginBottom: 4 }}>TARGET (Keep)</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#111827' }}>
                    {targetLead.first_name} {targetLead.last_name}
                  </div>
                  <div style={{ fontSize: 12, color: '#6b7280' }}>{targetLead.email}</div>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                    {targetLead.company_name || 'No company'}
                  </div>
                </div>
              </div>

              {/* Auto-select button */}
              <div style={{ marginBottom: 16 }}>
                <button
                  className="crm-btn crm-btn-ghost"
                  onClick={handleAutoSelect}
                  style={{ fontSize: 13, padding: '8px 12px' }}
                >
                  <CheckCircle size={14} style={{ marginRight: 6 }} />
                  Auto-select best values
                </button>
              </div>

              {/* Field Comparison */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {LEAD_FIELDS.map(({ key, label }) => {
                  const selection = fieldSelections[key] || 'target';
                  const sourceValue = sourceLead[key];
                  const targetValue = targetLead[key];

                  return (
                    <div
                      key={key}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 60px 1fr',
                        gap: 16,
                        padding: 12,
                        borderRadius: 8,
                        border: '1px solid #e5e7eb',
                        background: selection === 'source' ? '#f0f9ff' : '#f0fdf4',
                      }}
                    >
                      {/* Source Value */}
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 6,
                          cursor: 'pointer',
                          border: selection === 'source' ? '2px solid #2563eb' : '2px solid transparent',
                          background: 'white',
                          transition: 'all 0.15s',
                        }}
                        onClick={() => handleFieldSelect(key, 'source')}
                      >
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 4 }}>{label}</div>
                        <div style={{ fontSize: 13, color: '#111827' }}>{formatValue(sourceValue, key)}</div>
                      </div>

                      {/* Selection Indicator */}
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: selection === 'source' ? '#2563eb' : '#16a34a',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontSize: 12,
                      fontWeight: 600,
                    }}>
                      {selection === 'source' ? '←' : '→'}
                    </div>
                  </div>

                      {/* Target Value */}
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 6,
                          cursor: 'pointer',
                          border: selection === 'target' ? '2px solid #16a34a' : '2px solid transparent',
                          background: 'white',
                          transition: 'all 0.15s',
                        }}
                        onClick={() => handleFieldSelect(key, 'target')}
                      >
                        <div style={{ fontSize: 11, fontWeight: 600, color: '#6b7280', marginBottom: 4 }}>{label}</div>
                        <div style={{ fontSize: 13, color: '#111827' }}>{formatValue(targetValue, key)}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Warning */}
              <div style={{ marginTop: 24, padding: 12, background: '#fef3c7', borderRadius: 8, display: 'flex', gap: 12, alignItems: 'flex-start' }}>
                <AlertCircle size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                <div style={{ fontSize: 13, color: '#92400e' }}>
                  <strong>Warning:</strong> The source lead will be deleted after merging. This action cannot be undone. The target lead will retain all selected values.
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #e5e7eb', display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
          <button className="crm-btn crm-btn-ghost" onClick={onClose} disabled={isMerging}>
            Cancel
          </button>
          <button
            className="crm-btn crm-btn-primary"
            onClick={handleMerge}
            disabled={isMerging || !sourceLead || !targetLead}
          >
            {isMerging ? (
              <>
                <Loader2 size={14} className="animate-spin" /> Merging...
              </>
            ) : (
              <>
                <GitMerge size={14} /> Merge Leads
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
