import type { TextareaHTMLAttributes } from 'react';

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={`
        w-full px-3.5 py-2.5
        border border-gray-300 rounded-lg
        bg-white
        text-sm text-gray-900
        placeholder:text-gray-400
        transition-all duration-200
        focus:outline-none
        focus:border-blue-500
        focus:ring-2
        focus:ring-blue-500/20
        focus:shadow-sm
        hover:border-gray-400
        disabled:bg-gray-50
        disabled:text-gray-500
        disabled:cursor-not-allowed
        disabled:border-gray-200
        resize-vertical
        min-h-[80px]
        ${className || ''}
      `}
      {...props}
    />
  );
}
