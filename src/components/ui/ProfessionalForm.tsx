import type { ReactNode } from 'react';

interface FormSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
  icon?: ReactNode;
  variant?: 'default' | 'card';
}

export function FormSection({
  title,
  description,
  children,
  icon,
}: FormSectionProps) {
  return (
    <section style={{ marginBottom: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
        {icon && (
          <span style={{ color: '#2563eb', display: 'flex', alignItems: 'center' }}>
            {icon}
          </span>
        )}
        <h3 style={{ fontSize: 15, fontWeight: 700, color: '#111827', margin: 0 }}>
          {title}
        </h3>
      </div>
      {description && (
        <p style={{ fontSize: 12, color: '#6b7280', marginBottom: 10, marginTop: -8 }}>{description}</p>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>{children}</div>
    </section>
  );
}

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  children,
}: FormFieldProps) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <label
        htmlFor={id}
        style={{ fontSize: 13, fontWeight: 500, color: '#374151', display: 'flex', alignItems: 'center', gap: 4 }}
      >
        {label}
        {required && (
          <span style={{ color: '#ef4444' }} aria-label="required">*</span>
        )}
      </label>

      <div style={{ position: 'relative' }}>
        {children}
        {error && (
          <div style={{ position: 'absolute', insetBlockStart: 0, insetInlineEnd: 0, top: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', paddingRight: 12, pointerEvents: 'none' }}>
            <svg style={{ width: 16, height: 16, color: '#ef4444' }} fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
        )}
      </div>

      {!error && hint && (
        <p style={{ fontSize: 11, color: '#9ca3af', fontStyle: 'italic', margin: 0, lineHeight: 1.4 }}>
          {hint}
        </p>
      )}

      {error && (
        <p style={{ fontSize: 11, color: '#dc2626', fontWeight: 500, margin: 0 }} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface FormRowProps {
  children: ReactNode;
  cols?: 1 | 2 | 3 | 4;
  gap?: 'sm' | 'md' | 'lg';
}

export function FormRow({
  children,
  cols = 2,
  gap = 'md',
}: FormRowProps) {
  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 sm:grid-cols-2',
    3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
  };

  const gapSize = {
    sm: 'gap-3',
    md: 'gap-4',
    lg: 'gap-6',
  };

  return (
    <div className={`grid ${gridCols[cols]} ${gapSize[gap]}`}>
      {children}
    </div>
  );
}

interface FormActionsProps {
  onCancel: () => void;
  isSubmitting?: boolean;
  disabled?: boolean;
  submitText?: string;
  cancelText?: string;
  loadingText?: string;
  showUnsavedChanges?: boolean;
  position?: 'sticky' | 'static';
}

export function FormActions({
  onCancel,
  isSubmitting = false,
  disabled = false,
  submitText = 'Save',
  cancelText = 'Cancel',
  loadingText = 'Saving...',
  showUnsavedChanges = false,
  position = 'sticky',
}: FormActionsProps) {
  const isSticky = position === 'sticky';
  
  return (
    <div className={isSticky 
      ? 'sticky bottom-0 z-30 bg-white/95 backdrop-blur-sm border-t border-gray-200 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] px-6 py-4 mt-8' 
      : 'mt-8 pt-6 border-t border-gray-200'
    }>
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-4">
        {showUnsavedChanges && (
          <div className="flex items-center gap-2 text-xs font-medium text-amber-600 bg-amber-50 px-3 py-1.5 rounded-full sm:mr-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Unsaved changes
          </div>
        )}

        <div className="flex items-center gap-3 sm:ml-auto">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="
              px-5
              py-2.5
              min-w-[100px]
              rounded-lg
              border
              border-gray-300
              bg-white
              text-xs
              font-semibold
              text-gray-700
              hover:bg-gray-50
              hover:border-gray-400
              focus:outline-none
              focus:ring-2
              focus:ring-gray-400
              focus:ring-offset-2
              disabled:opacity-50
              disabled:cursor-not-allowed
              transition-all
              duration-200
            "
          >
            {cancelText}
          </button>

          <button
            type="submit"
            disabled={isSubmitting || disabled}
            className="
              px-5
              py-2.5
              min-w-[130px]
              rounded-lg
              bg-gradient-to-r from-blue-600 to-blue-700
              text-white
              text-xs
              font-semibold
              hover:from-blue-700
              hover:to-blue-800
              focus:outline-none
              focus:ring-2
              focus:ring-blue-500
              focus:ring-offset-2
              disabled:opacity-50
              disabled:cursor-not-allowed
              disabled:from-gray-400
              disabled:to-gray-500
              transition-all
              duration-200
              shadow-sm
              hover:shadow-md
              flex
              items-center
              justify-center
              gap-2
            "
          >
            {isSubmitting ? (
              <>
                <svg
                  className="h-4 w-4 animate-spin"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.37 0 0 5.37 0 12h4zm2 5.29A7.96 7.96 0 014 12H0c0 3.04 1.14 5.82 3 7.94l3-2.65z"
                  />
                </svg>
                {loadingText}
              </>
            ) : (
              submitText
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// Helper component for section-level descriptions
interface FormDescriptionProps {
  children: ReactNode;
  className?: string;
}

export function FormDescription({ children, className = '' }: FormDescriptionProps) {
  return (
    <p className={`text-xs text-gray-500 leading-relaxed ${className}`}>
      {children}
    </p>
  );
}

// Helper component for form-level messages (success, warning, info)
interface FormMessageProps {
  type?: 'success' | 'warning' | 'info' | 'error';
  children: ReactNode;
  className?: string;
}

export function FormMessage({ type = 'info', children, className = '' }: FormMessageProps) {
  const styles = {
    success: 'bg-green-50 border-green-200 text-green-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-700',
    info: 'bg-blue-50 border-blue-200 text-blue-700',
    error: 'bg-red-50 border-red-200 text-red-700',
  };

  const icons = {
    success: (
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
      </svg>
    ),
    warning: (
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
      </svg>
    ),
    info: (
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
    ),
    error: (
      <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
      </svg>
    ),
  };

  return (
    <div className={`flex items-start gap-2 p-3 rounded-lg border ${styles[type]} ${className}`}>
      <span className="flex-shrink-0 mt-0.5">{icons[type]}</span>
      <span className="text-xs font-medium leading-relaxed">{children}</span>
    </div>
  );
}

// Helper component for field groups without section headers
interface FormGroupProps {
  children: ReactNode;
  className?: string;
}

export function FormGroup({ children, className = '' }: FormGroupProps) {
  return (
    <div className={`space-y-4 ${className}`}>
      {children}
    </div>
  );
}