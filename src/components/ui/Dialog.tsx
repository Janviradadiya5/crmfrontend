import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  footer?: ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  hideCloseButton?: boolean;
  children: ReactNode;
}

export function Dialog({ isOpen, onClose, title, subtitle, icon, footer, maxWidth = 'lg', hideCloseButton = false, children }: DialogProps) {
  if (!isOpen) return null;

  const maxWidthClasses: Record<string, string> = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '3xl': 'max-w-3xl',
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };

  return createPortal(
    <div
      style={{ background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(2px)' }}
      className="fixed inset-0 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      onKeyDown={handleKeyDown}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dialog-title"
    >
      <div
        className={`rounded-2xl w-full ${maxWidthClasses[maxWidth]} max-h-[90vh] flex flex-col overflow-hidden`}
        style={{
          background: '#ffffff',
          boxShadow: '0 20px 60px rgba(0,0,0,0.18)',
          animation: 'dialogIn 0.18s ease',
        }}
        onClick={(e) => e.stopPropagation()}
        role="document"
      >
        {/* Header */}
        <div
          className="flex items-start justify-between flex-shrink-0"
          style={{
            background: '#ffffff',
            padding: '24px 28px 18px 28px',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <div className="flex items-center gap-3">
            {icon && (
              <div
                className="flex items-center justify-center flex-shrink-0"
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  background: '#2563eb',
                  color: '#fff',
                  boxShadow: '0 2px 8px rgba(37,99,235,0.3)',
                }}
              >
                {icon}
              </div>
            )}
            <div>
              <h2 id="dialog-title" style={{ fontSize: 20, fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>
                {title}
              </h2>
              {subtitle && (
                <p style={{ fontSize: 13, color: '#6b7280', marginTop: 4, lineHeight: 1.4 }}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {!hideCloseButton && (
            <button
              onClick={onClose}
              style={{
                width: 32,
                height: 32,
                borderRadius: '50%',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#9ca3af',
                flexShrink: 0,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = '#f3f4f6';
                e.currentTarget.style.color = '#374151';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
                e.currentTarget.style.color = '#9ca3af';
              }}
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Scrollable body */}
        <div
          className="overflow-y-auto flex-1"
          style={{ background: '#ffffff', padding: '20px 28px' }}
        >
          {children}
        </div>

        {/* Sticky footer */}
        {footer && (
          <div
            className="flex justify-end gap-3 flex-shrink-0"
            style={{
              background: '#f9fafb',
              padding: '16px 28px',
              borderTop: '1px solid #f0f0f0',
            }}
          >
            {footer}
          </div>
        )}
      </div>

      <style>{`
        @keyframes dialogIn {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
      `}</style>
    </div>,
    document.body
  );
}
