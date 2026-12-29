import React from 'react';
import { getStatusMeta } from '../../constants/statusMeta';

export default function StatusBadge({ status, showDot = false, className = '' }) {
  const meta = getStatusMeta(status);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold leading-none whitespace-nowrap ${meta.badge} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />}
      <span>{meta.label}</span>
    </span>
  );
}
