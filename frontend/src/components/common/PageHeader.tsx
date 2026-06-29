import React from 'react';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center md:justify-between border-b border-slate-100 pb-5 mb-6 text-left">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 m-0">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && (
        <div className="mt-4 flex md:mt-0 md:ml-4 space-x-2">
          {actions}
        </div>
      )}
    </div>
  );
}
