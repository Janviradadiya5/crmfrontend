import type { InputHTMLAttributes } from 'react';

export function Input({ className, style, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`
        w-full h-11 px-4 bg-white
        placeholder:text-gray-400 text-sm text-gray-900
        focus:outline-none
        disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed
        ${className || ''}
      `}
      style={{
        border: '1px solid #e5e7eb',
        borderRadius: '0.5rem',
        boxSizing: 'border-box',
        ...style,
      }}
      onFocus={(e) => {
        e.currentTarget.style.borderColor = '#3b82f6';
        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(59,130,246,0.1)';
        props.onFocus?.(e);
      }}
      onBlur={(e) => {
        e.currentTarget.style.borderColor = '#e5e7eb';
        e.currentTarget.style.boxShadow = 'none';
        props.onBlur?.(e);
      }}
      {...props}
    />
  );
}
