import { X } from 'lucide-react';

interface Shortcut {
  keys: string[];
  description: string;
}

interface ShortcutGroup {
  title: string;
  shortcuts: Shortcut[];
}

const shortcutGroups: ShortcutGroup[] = [
  {
    title: 'Global',
    shortcuts: [
      { keys: ['⌘', 'K'], description: 'Global search' },
      { keys: ['⌘', '/'], description: 'Show this help' },
    ],
  },
  {
    title: 'Navigation',
    shortcuts: [
      { keys: ['⌘', '1'], description: 'Go to Dashboard' },
      { keys: ['⌘', '2'], description: 'Go to Leads' },
      { keys: ['⌘', '3'], description: 'Go to Contacts' },
      { keys: ['⌘', '4'], description: 'Go to Companies' },
      { keys: ['⌘', '5'], description: 'Go to Customers' },
      { keys: ['⌘', '6'], description: 'Go to Deals' },
    ],
  },
  {
    title: 'Actions',
    shortcuts: [
      { keys: ['⌘', 'N'], description: 'Create new item' },
      { keys: ['⌘', 'S'], description: 'Save form' },
      { keys: ['Esc'], description: 'Close modal/dropdown' },
    ],
  },
];

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  if (!isOpen) return null;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(0, 0, 0, 0.5)' }} onClick={onClose} />
      <div style={{ position: 'relative', background: 'white', borderRadius: 12, width: 500, maxHeight: '80vh', overflow: 'auto', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <h2 style={{ fontSize: 18, fontWeight: 600, margin: 0 }}>Keyboard Shortcuts</h2>
          <button
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>

        {shortcutGroups.map((group, groupIndex) => (
          <div key={groupIndex} style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {group.title}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {group.shortcuts.map((shortcut, shortcutIndex) => (
                <div
                  key={shortcutIndex}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    borderRadius: 6,
                    background: '#f9fafb',
                  }}
                >
                  <span style={{ fontSize: 14, color: '#374151' }}>{shortcut.description}</span>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {shortcut.keys.map((key, keyIndex) => (
                      <span
                        key={keyIndex}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          minWidth: 28,
                          height: 28,
                          padding: '0 8px',
                          fontSize: 12,
                          fontWeight: 500,
                          color: '#374151',
                          background: 'white',
                          border: '1px solid #d1d5db',
                          borderRadius: 4,
                          boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
                        }}
                      >
                        {key}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div style={{ marginTop: 24, paddingTop: 16, borderTop: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }}>
          Press <kbd style={{ padding: '2px 6px', background: '#f3f4f6', borderRadius: 4, border: '1px solid #d1d5db', fontFamily: 'monospace' }}>Esc</kbd> or click outside to close
        </div>
      </div>
    </div>
  );
}
