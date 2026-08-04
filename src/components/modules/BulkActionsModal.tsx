import { useState } from 'react';
import { Trash2, User, X } from 'lucide-react';
import { toast } from 'sonner';

interface BulkActionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onAction: (action: string, params?: any) => void;
  availableActions?: string[];
  entityType?: string;
}

export function BulkActionsModal({
  isOpen,
  onClose,
  selectedCount,
  onAction,
  availableActions = ['delete', 'assign'],
  entityType = 'items',
}: BulkActionsModalProps) {
  const [selectedAction, setSelectedAction] = useState<string | null>(null);
  const [assignToUserId, setAssignToUserId] = useState('');

  const handleAction = () => {
    if (!selectedAction) {
      toast.error('Please select an action');
      return;
    }

    if (selectedAction === 'assign' && !assignToUserId) {
      toast.error('Please select a user to assign to');
      return;
    }

    onAction(selectedAction, selectedAction === 'assign' ? { userId: assignToUserId } : undefined);
    onClose();
    setSelectedAction(null);
    setAssignToUserId('');
  };

  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={onClose} />
      <div style={{ position: 'relative', background: 'white', borderRadius: 8, width: 450, padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Bulk Actions</h3>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div style={{ marginBottom: 16, padding: 12, background: '#f3f4f6', borderRadius: 6 }}>
          <span style={{ fontSize: 13, color: '#374151' }}>
            <strong>{selectedCount}</strong> {entityType} selected
          </span>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 8 }}>Select Action</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {availableActions.includes('delete') && (
              <button
                type="button"
                onClick={() => setSelectedAction('delete')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: selectedAction === 'delete' ? '2px solid #dc2626' : '2px solid #e5e7eb',
                  background: 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <Trash2 size={16} color={selectedAction === 'delete' ? '#dc2626' : '#6b7280'} />
                <span style={{ fontSize: 13, color: '#374151' }}>Delete Selected</span>
              </button>
            )}

            {availableActions.includes('assign') && (
              <button
                type="button"
                onClick={() => setSelectedAction('assign')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 12px',
                  borderRadius: 6,
                  border: selectedAction === 'assign' ? '2px solid #2563eb' : '2px solid #e5e7eb',
                  background: 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <User size={16} color={selectedAction === 'assign' ? '#2563eb' : '#6b7280'} />
                <span style={{ fontSize: 13, color: '#374151' }}>Assign to User</span>
              </button>
            )}
          </div>
        </div>

        {selectedAction === 'assign' && (
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: '#374151', marginBottom: 6 }}>Assign To</label>
            <select
              className="crm-filter-select"
              style={{ width: '100%', padding: '8px 12px' }}
              value={assignToUserId}
              onChange={e => setAssignToUserId(e.target.value)}
            >
              <option value="">Select a user...</option>
              <option value="user1">John Doe</option>
              <option value="user2">Jane Smith</option>
              <option value="user3">Bob Johnson</option>
            </select>
          </div>
        )}

        {selectedAction === 'delete' && (
          <div style={{ marginBottom: 20, padding: 12, background: '#fef2f2', borderRadius: 6, border: '1px solid #fecaca' }}>
            <span style={{ fontSize: 12, color: '#991b1b' }}>
              <strong>Warning:</strong> This action cannot be undone. All selected {entityType} will be permanently deleted.
            </span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button className="crm-btn crm-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="crm-btn crm-btn-primary" onClick={handleAction} disabled={!selectedAction}>
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
}
