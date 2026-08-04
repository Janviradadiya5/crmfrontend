import type { ReactNode } from 'react';

interface FormSectionProps {
  icon: ReactNode;
  title: string;
  children: ReactNode;
}

export function FormSection({ icon, title, children }: FormSectionProps) {
  return (
    <div className="mb-6 last:mb-0">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-md bg-blue-50 text-[--crm-primary] flex items-center justify-center">
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-gray-800">{title}</h3>
      </div>
      <div className="grid grid-cols-2 gap-4 pl-8">{children}</div>
    </div>
  );
}
