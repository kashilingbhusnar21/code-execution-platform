import React from 'react';
import { DIFFICULTY_META } from '../constants/statusMeta';

/**
 * DSA Solving Progress Component with Circular Donut Indicator
 * Uses unified semantic colors from statusMeta.js (Easy=Emerald, Medium=Amber, Hard=Red).
 */
const DsaProgressCard = ({ userProgress, problems = [], attemptingCount = 0 }) => {
  const totalProblems = userProgress?.totalProblems ?? problems.length ?? 0;
  const solvedCount = userProgress?.solvedProblems ?? (userProgress?.solvedProblemIds?.length || 0);
  const overallPercentage = totalProblems > 0
    ? Math.round((solvedCount / totalProblems) * 1000) / 10
    : 0;

  const solvedSet = new Set((userProgress?.solvedProblemIds || []).map(String));

  const easyTotal = userProgress?.difficultyStats?.EASY?.total
    ?? problems.filter((p) => p.difficulty === 'EASY').length;
  const easySolved = userProgress?.difficultyStats?.EASY?.solved
    ?? problems.filter((p) => p.difficulty === 'EASY' && solvedSet.has(String(p.id))).length;

  const mediumTotal = userProgress?.difficultyStats?.MEDIUM?.total
    ?? problems.filter((p) => p.difficulty === 'MEDIUM').length;
  const mediumSolved = userProgress?.difficultyStats?.MEDIUM?.solved
    ?? problems.filter((p) => p.difficulty === 'MEDIUM' && solvedSet.has(String(p.id))).length;

  const hardTotal = userProgress?.difficultyStats?.HARD?.total
    ?? problems.filter((p) => p.difficulty === 'HARD').length;
  const hardSolved = userProgress?.difficultyStats?.HARD?.solved
    ?? problems.filter((p) => p.difficulty === 'HARD' && solvedSet.has(String(p.id))).length;

  const easyPercent = easyTotal > 0 ? Math.min(100, Math.round((easySolved / easyTotal) * 100)) : 0;
  const mediumPercent = mediumTotal > 0 ? Math.min(100, Math.round((mediumSolved / mediumTotal) * 100)) : 0;
  const hardPercent = hardTotal > 0 ? Math.min(100, Math.round((hardSolved / hardTotal) * 100)) : 0;

  const size = 136;
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const safeTotal = totalProblems > 0 ? totalProblems : 1;
  const easyArc = (easySolved / safeTotal) * circumference;
  const medArc = (mediumSolved / safeTotal) * circumference;
  const hardArc = (hardSolved / safeTotal) * circumference;

  const medOffset = -easyArc;
  const hardOffset = -(easyArc + medArc);

  const rows = [
    { key: 'EASY', label: 'Easy', solved: easySolved, total: easyTotal, pct: easyPercent, meta: DIFFICULTY_META.EASY, bg: 'bg-emerald-50/70 border-emerald-200/80' },
    { key: 'MEDIUM', label: 'Medium', solved: mediumSolved, total: mediumTotal, pct: mediumPercent, meta: DIFFICULTY_META.MEDIUM, bg: 'bg-amber-50/70 border-amber-200/80' },
    { key: 'HARD', label: 'Hard', solved: hardSolved, total: hardTotal, pct: hardPercent, meta: DIFFICULTY_META.HARD, bg: 'bg-red-50/70 border-red-200/80' },
  ];

  return (
    <div className="mb-5 rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-[#E4E7EC] pb-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
            DSA Solving Progress
          </span>
        </div>
        <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#0F766E]">
          {overallPercentage}% Completed
        </span>
      </div>

      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        {/* Donut Indicator */}
        <div className="flex flex-col items-center justify-center min-w-[170px]">
          <div className="relative" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="transform -rotate-90" viewBox={`0 0 ${size} ${size}`}>
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke="#E4E7EC"
                strokeWidth={strokeWidth}
              />
              {easyArc > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={DIFFICULTY_META.EASY.stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${easyArc} ${circumference - easyArc}`}
                  strokeDashoffset={0}
                  strokeLinecap="butt"
                  className="transition-all duration-700 ease-out"
                />
              )}
              {medArc > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={DIFFICULTY_META.MEDIUM.stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${medArc} ${circumference - medArc}`}
                  strokeDashoffset={medOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-700 ease-out"
                />
              )}
              {hardArc > 0 && (
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="transparent"
                  stroke={DIFFICULTY_META.HARD.stroke}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${hardArc} ${circumference - hardArc}`}
                  strokeDashoffset={hardOffset}
                  strokeLinecap="butt"
                  className="transition-all duration-700 ease-out"
                />
              )}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none">
              <div className="flex items-baseline justify-center tabular-nums">
                <span className="text-2xl font-bold tracking-tight text-[#111827]">{solvedCount}</span>
                <span className="ml-0.5 text-xs font-medium text-[#6B7280]">/{totalProblems}</span>
              </div>
              <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] font-semibold text-emerald-700">
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Solved</span>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-[#4B5563]">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="tabular-nums">{attemptingCount} Attempting</span>
          </div>
        </div>

        {/* Difficulty Breakdown */}
        <div className="flex flex-col gap-2 flex-1 max-w-sm w-full">
          {rows.map((r) => (
            <div key={r.key} className={`rounded-lg border px-3.5 py-2 ${r.bg}`}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className={`font-semibold ${r.meta.text}`}>{r.label}</span>
                <span className="tabular-nums text-xs">
                  <span className="font-bold text-[#111827]">{r.solved}</span>
                  <span className="text-[#6B7280]">/{r.total}</span>
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/90">
                <div className={`h-full rounded-full transition-all duration-500 ${r.meta.bar}`} style={{ width: `${r.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Topic Breakdown */}
        {userProgress?.topicStats && userProgress.topicStats.length > 0 && (
          <div className="border-t border-[#E4E7EC] pt-4 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0 lg:max-w-xs w-full">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
              Topics
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-1">
              {userProgress.topicStats.map((topic) => (
                <span
                  key={topic.name}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium border ${
                    topic.solved > 0
                      ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                      : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#4B5563]'
                  }`}
                >
                  <span>{topic.name}</span>
                  <span className="tabular-nums text-[10px] text-[#6B7280]">
                    {topic.solved}/{topic.total}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DsaProgressCard;
