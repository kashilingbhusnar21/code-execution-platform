import React from 'react';

export default function Spinner({ label = 'Loading...', size = 'md', className = '' }) {
  const dims = size === 'sm' ? 'h-4 w-4 border-2' : size === 'lg' ? 'h-8 w-8 border-[3px]' : 'h-6 w-6 border-2';

  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-2.5 ${className}`}>
      <span
        className={`inline-block animate-spin rounded-full border-[#0F766E] border-t-transparent ${dims}`}
        aria-hidden="true"
      />
      {label && <span className="text-xs font-medium text-[#4B5563]">{label}</span>}
    </div>
  );
}
