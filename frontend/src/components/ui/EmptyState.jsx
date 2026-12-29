import React from 'react';

export default function EmptyState({ icon, title, description, action, className = '' }) {
  return (
    <div
      className={`rounded-xl border border-dashed border-[#CBD2DC] bg-white px-6 py-10 text-center ${className}`}
    >
      {icon && (
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-[#111827]">{title}</p>
      {description && <p className="mx-auto mt-1 max-w-md text-xs text-[#6B7280] leading-relaxed">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
