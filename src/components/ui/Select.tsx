import type { SelectHTMLAttributes } from 'react';

export function Select({ className, style, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`
        w-full h-11 px-4
        text-sm text-gray-900 bg-white
        cursor-pointer
        disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed
        focus:outline-none
        pr-10
        transition-all duration-200
        ${className || ''}
      `}
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: '0.5rem',
        boxSizing: 'border-box',
        appearance: 'none',
        WebkitAppearance: 'none',
        backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 0.75rem center',
        backgroundSize: '1rem 1rem',
        ...style,
      }}
      onMouseEnter={(e) => {
        if (!props.disabled) {
          e.currentTarget.style.borderColor = '#9ca3af';
          e.currentTarget.style.backgroundColor = '#fafafa';
        }
        props.onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        if (!props.disabled) {
          e.currentTarget.style.borderColor = '#e5e7eb';
          e.currentTarget.style.backgroundColor = 'white';
        }
        props.onMouseLeave?.(e);
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = '#3b82f6';
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)';
        e.currentTarget.style.backgroundColor = 'white';
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = '#e5e7eb';
        e.currentTarget.style.boxShadow = 'none';
        e.currentTarget.style.backgroundColor = 'white';
        props.onBlur?.(e);
      }}
      {...props}
    >
      {children}
    </select>
  );
}
