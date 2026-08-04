import type { ButtonHTMLAttributes, ReactNode, CSSProperties } from 'react';
import { Loader2 } from 'lucide-react';

export function Button({
  className,
  variant = 'primary',
  size = 'default',
  isLoading = false,
  loadingText = 'Saving...',
  children,
  style,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'default' | 'sm' | 'lg';
  isLoading?: boolean;
  loadingText?: string;
  children: ReactNode;
}) {
  const baseStyles: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontWeight: 600,
    borderRadius: '8px',
    transition: 'all 0.2s',
    outline: 'none',
    cursor: props.disabled || isLoading ? 'not-allowed' : 'pointer',
    opacity: props.disabled || isLoading ? 0.5 : 1,
    border: 'none', // Reset default browser border
  };

  const variantStyles: Record<string, CSSProperties> = {
    primary: {
      backgroundColor: '#2563eb',
      color: '#ffffff',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
    },
    secondary: {
      backgroundColor: '#ffffff',
      border: '1px solid #d1d5db',
      color: '#374151',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: '#4b5563',
    },
    danger: {
      backgroundColor: '#dc2626',
      color: '#ffffff',
      boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
    },
  };

  const sizeStyles: Record<string, CSSProperties> = {
    sm: { height: '36px', padding: '0 16px', fontSize: '12px' },
    default: { height: '40px', padding: '0 20px', fontSize: '14px' },
    lg: { height: '48px', padding: '0 28px', fontSize: '16px' },
  };

  const combinedStyles: CSSProperties = {
    ...baseStyles,
    ...variantStyles[variant],
    ...sizeStyles[size],
    ...style,
  };

  return (
    <button
      className={className}
      style={combinedStyles}
      disabled={isLoading || props.disabled}
      onMouseEnter={(e) => {
        if (props.disabled || isLoading) return;
        if (variant === 'primary') e.currentTarget.style.backgroundColor = '#1d4ed8';
        if (variant === 'secondary') {
          e.currentTarget.style.backgroundColor = '#f9fafb';
          e.currentTarget.style.borderColor = '#9ca3af';
        }
        if (variant === 'ghost') e.currentTarget.style.backgroundColor = '#f3f4f6';
        if (variant === 'danger') e.currentTarget.style.backgroundColor = '#b91c1c';
      }}
      onMouseLeave={(e) => {
        if (props.disabled || isLoading) return;
        if (variant === 'primary') e.currentTarget.style.backgroundColor = '#2563eb';
        if (variant === 'secondary') {
          e.currentTarget.style.backgroundColor = '#ffffff';
          e.currentTarget.style.borderColor = '#d1d5db';
        }
        if (variant === 'ghost') e.currentTarget.style.backgroundColor = 'transparent';
        if (variant === 'danger') e.currentTarget.style.backgroundColor = '#dc2626';
      }}
      onFocus={(e) => {
        if (variant === 'primary') e.currentTarget.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.3)';
        if (variant === 'secondary') e.currentTarget.style.boxShadow = '0 0 0 3px rgba(156, 163, 175, 0.3)';
        if (variant === 'danger') e.currentTarget.style.boxShadow = '0 0 0 3px rgba(220, 38, 38, 0.3)';
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        if (variant === 'primary' || variant === 'danger') e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)';
        if (variant === 'secondary') e.currentTarget.style.boxShadow = '0 1px 2px rgba(0, 0, 0, 0.05)';
        props.onBlur?.(e);
      }}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />
          {loadingText}
        </>
      ) : (
        children
      )}
    </button>
  );
}
