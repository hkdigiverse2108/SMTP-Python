import React from 'react';

interface LoaderProps {
  fullscreen?: boolean;
}

export function Loader({ fullscreen = false }: LoaderProps) {
  const spinner = (
    <div className="flex flex-col items-center justify-center space-y-3">
      <div className="w-12 h-12 border-4 border-primary-mid/20 border-t-primary-mid rounded-full animate-spin"></div>
      <p className="text-sm font-semibold text-primary">Loading...</p>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center z-50">
        {spinner}
      </div>
    );
  }

  return <div className="py-12 flex justify-center w-full">{spinner}</div>;
}
