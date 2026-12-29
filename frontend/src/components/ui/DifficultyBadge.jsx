import React from 'react';
import { getDifficultyMeta } from '../../constants/statusMeta';

export default function DifficultyBadge({ difficulty, size = 'sm', className = '' }) {
  const meta = getDifficultyMeta(difficulty);
  const sizeClass = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]';

  return (
    <span
      className={`inline-flex items-center rounded-full border font-semibold leading-none whitespace-nowrap ${sizeClass} ${meta.badge} ${className}`}
    >
      {meta.label}
    </span>
  );
}
