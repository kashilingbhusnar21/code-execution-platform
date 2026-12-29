export const DIFFICULTY_META = {
  EASY: {
    label: 'Easy',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    text: 'text-emerald-700',
    bar: 'bg-emerald-600',
    stroke: '#047857',
  },
  MEDIUM: {
    label: 'Medium',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    text: 'text-amber-700',
    bar: 'bg-amber-500',
    stroke: '#B45309',
  },
  HARD: {
    label: 'Hard',
    badge: 'bg-red-50 text-red-700 border-red-200',
    text: 'text-red-700',
    bar: 'bg-red-600',
    stroke: '#B91C1C',
  },
};

export const STATUS_META = {
  ACCEPTED: { label: 'Accepted', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-600' },
  SUCCESS: { label: 'Success', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-600' },
  WRONG_ANSWER: { label: 'Wrong Answer', badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-600' },
  COMPILE_ERROR: { label: 'Compile Error', badge: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-600' },
  COMPILATION_ERROR: { label: 'Compilation Error', badge: 'bg-orange-50 text-orange-700 border-orange-200', dot: 'bg-orange-600' },
  RUNTIME_ERROR: { label: 'Runtime Error', badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-600' },
  TIME_LIMIT_EXCEEDED: { label: 'Time Limit Exceeded', badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  TIMEOUT: { label: 'Timeout', badge: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  PENDING: { label: 'Pending', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-600' },
  RUNNING: { label: 'Running', badge: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-600' },
  ERROR: { label: 'Error', badge: 'bg-red-50 text-red-700 border-red-200', dot: 'bg-red-600' },
};

export const getDifficultyMeta = (difficulty) =>
  DIFFICULTY_META[String(difficulty || '').toUpperCase()] || {
    label: difficulty || 'Unknown',
    badge: 'bg-gray-100 text-gray-700 border-gray-200',
    text: 'text-gray-700',
    bar: 'bg-gray-500',
    stroke: '#6B7280',
  };

export const getStatusMeta = (status) =>
  STATUS_META[String(status || '').toUpperCase()] || {
    label: status ? String(status).replace(/_/g, ' ') : 'Idle',
    badge: 'bg-gray-100 text-gray-700 border-gray-200',
    dot: 'bg-gray-400',
  };
