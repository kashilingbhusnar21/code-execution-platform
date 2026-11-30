import React from 'react';

/**
 * DSA Solving Progress Component (LeetCode / Linear inspired)
 * Displays:
 * - Dynamic completion percentage
 * - Smooth horizontal segmented progress bar with success color (#3FB950)
 * - Detailed difficulty metrics (Easy, Medium, Hard) and attempting status
 */
const DsaProgressCard = ({ userProgress, problems = [], attemptingCount = 0 }) => {
  // 1. Calculate overall counts safely
  const totalProblems = userProgress?.totalProblems ?? problems.length ?? 0;
  const solvedCount = userProgress?.solvedProblems ?? (userProgress?.solvedProblemIds?.length || 0);
  const overallPercentage = totalProblems > 0
    ? Math.round((solvedCount / totalProblems) * 1000) / 10
    : 0;

  // 2. Derive difficulty stats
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

  const safeTotal = totalProblems > 0 ? totalProblems : 1;
  const easyPercent = (easySolved / safeTotal) * 100;
  const mediumPercent = (mediumSolved / safeTotal) * 100;
  const hardPercent = (hardSolved / safeTotal) * 100;

  return (
    <div className="mb-6 rounded-xl border border-[#30363D] bg-[#161B22] p-5 shadow-sm transition-all">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-2 w-2 rounded-full bg-[#3FB950] animate-pulse" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
            DSA Solving Progress
          </h3>
          <span className="text-xs text-[#8B949E]">•</span>
          <span className="text-xs font-medium text-[#E6EDF3]">
            <span className="font-semibold text-white">{solvedCount}</span>
            <span className="text-[#8B949E]">/{totalProblems} Solved</span>
          </span>
          {attemptingCount > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-[#D29922]">
              <span>•</span>
              <span>{attemptingCount} Attempting</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xl font-bold tracking-tight text-[#E6EDF3]">
            {overallPercentage}%
          </span>
          <span className="rounded-md border border-[#30363D] bg-[#1C2128] px-2 py-0.5 text-[11px] font-medium text-[#8B949E]">
            Completed
          </span>
        </div>
      </div>

      {/* Smooth Horizontal Progress Bar */}
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[#21262D] border border-[#30363D]/60 flex">
        {easyPercent > 0 && (
          <div
            className="h-full bg-[#3FB950] transition-all duration-700 ease-out"
            style={{ width: `${easyPercent}%` }}
            title={`Easy: ${easySolved}/${easyTotal}`}
          />
        )}
        {mediumPercent > 0 && (
          <div
            className="h-full bg-[#D29922] transition-all duration-700 ease-out"
            style={{ width: `${mediumPercent}%` }}
            title={`Medium: ${mediumSolved}/${mediumTotal}`}
          />
        )}
        {hardPercent > 0 && (
          <div
            className="h-full bg-[#F85149] transition-all duration-700 ease-out"
            style={{ width: `${hardPercent}%` }}
            title={`Hard: ${hardSolved}/${hardTotal}`}
          />
        )}
      </div>

      {/* Difficulty Breakdown Grid */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Easy */}
        <div className="flex items-center justify-between rounded-lg border border-[#30363D]/70 bg-[#1C2128]/70 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#3FB950]" />
            <span className="text-xs font-medium text-[#E6EDF3]">Easy</span>
          </div>
          <div className="text-xs">
            <span className="font-semibold text-[#3FB950]">{easySolved}</span>
            <span className="text-[#8B949E]">/{easyTotal}</span>
          </div>
        </div>

        {/* Medium */}
        <div className="flex items-center justify-between rounded-lg border border-[#30363D]/70 bg-[#1C2128]/70 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#D29922]" />
            <span className="text-xs font-medium text-[#E6EDF3]">Medium</span>
          </div>
          <div className="text-xs">
            <span className="font-semibold text-[#D29922]">{mediumSolved}</span>
            <span className="text-[#8B949E]">/{mediumTotal}</span>
          </div>
        </div>

        {/* Hard */}
        <div className="flex items-center justify-between rounded-lg border border-[#30363D]/70 bg-[#1C2128]/70 px-3.5 py-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F85149]" />
            <span className="text-xs font-medium text-[#E6EDF3]">Hard</span>
          </div>
          <div className="text-xs">
            <span className="font-semibold text-[#F85149]">{hardSolved}</span>
            <span className="text-[#8B949E]">/{hardTotal}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DsaProgressCard;
