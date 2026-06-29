import React from 'react';

interface FormFieldProps {
  label: string;
  error?: string;
  children: React.ReactNode;
  required?: boolean;
}

export function FormField({ label, error, children, required = false }: FormFieldProps) {
  return (
    <div className="mb-4 w-full text-left">
      <label className="block text-sm font-semibold text-slate-700 mb-1">
        {label} {required && <span className="text-danger">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-danger font-medium">
          {error}
        </p>
      )}
    </div>
  );
}
