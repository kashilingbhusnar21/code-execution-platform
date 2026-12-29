import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const WEEK_INFO = [
  { week: 1, title: 'Week 1 — Arrays, Pointers, Prefix & Window', target: 'Build speed on O(n) scans, hashing, and window rules.' },
  { week: 2, title: 'Week 2 — Binary Search, Stacks & Matrices', target: 'Master log(n) search spaces, answer search, and monotonic stacks.' },
  { week: 3, title: 'Week 3 — Linked Lists, Intervals & Heaps', target: 'Handle pointer rewiring, overlapping ranges, and top-k priority queues.' },
  { week: 4, title: 'Week 4 — Trees & Graphs', target: 'Cover DFS/BFS traversals, multi-source grid BFS, and topological order.' },
  { week: 5, title: 'Week 5 — Union Find, Backtracking, Greedy & DP', target: 'Finish disjoint sets, recursion trees, greedy invariants, and core DP states.' },
];

const PatternsPage = () => {
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('PATTERNS'); // 'PATTERNS' | 'PLAN'
  const [scopeFilter, setScopeFilter] = useState('ALL'); // 'ALL' | 'CORE' | 'BONUS'
  const [search, setSearch] = useState('');
  const [hideHints, setHideHints] = useState(false);
  const [viewMode, setViewMode] = useState('GRID'); // 'GRID' | 'LIST'
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.getAllPatterns();
        setPatterns(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading patterns:', err);
        setError('Could not load pattern tracks right now.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalStats = useMemo(() => {
    const total = patterns.reduce((sum, p) => sum + p.problemCount, 0);
    const solved = patterns.reduce((sum, p) => sum + p.solvedCount, 0);
    const easy = patterns.reduce((sum, p) => sum + p.easyCount, 0);
    const medium = patterns.reduce((sum, p) => sum + p.mediumCount, 0);
    const hard = patterns.reduce((sum, p) => sum + p.hardCount, 0);
    const coreCount = patterns.filter((p) => p.core).length;
    const bonusCount = patterns.length - coreCount;
    return {
      total,
      solved,
      easy,
      medium,
      hard,
      coreCount,
      bonusCount,
      pct: total > 0 ? Math.round((solved / total) * 100) : 0,
    };
  }, [patterns]);

  const filteredPatterns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patterns.filter((p) => {
      if (scopeFilter === 'CORE' && !p.core) return false;
      if (scopeFilter === 'BONUS' && p.core) return false;
      if (q) {
        const matchPattern = p.name.toLowerCase().includes(q);
        const matchProblem = (p.problems || []).some((pr) => pr.title.toLowerCase().includes(q));
        if (!matchPattern && !matchProblem) return false;
      }
      return true;
    });
  }, [patterns, scopeFilter, search]);

  const continuePattern = useMemo(() => {
    if (!isAuth || patterns.length === 0) return null;
    const inProgress = patterns.find(
      (p) => p.problemCount > 0 && p.solvedCount > 0 && p.solvedCount < p.problemCount
    );
    if (inProgress) return inProgress;
    return patterns.find((p) => p.problemCount > 0 && p.solvedCount < p.problemCount) || null;
  }, [patterns, isAuth]);

  const renderPatternCard = (pattern) => {
    const pct = pattern.problemCount > 0 ? Math.round((pattern.solvedCount / pattern.problemCount) * 100) : 0;
    const numLabel = String(pattern.displayOrder).padStart(2, '0');
    const detailUrl = hideHints ? `/patterns/${pattern.slug}?hideHints=1` : `/patterns/${pattern.slug}`;
    const isComplete = isAuth && pattern.problemCount > 0 && pattern.solvedCount === pattern.problemCount;
    const isInProgress = isAuth && pattern.solvedCount > 0 && !isComplete;

    return (
      <Link
        key={pattern.slug}
        to={detailUrl}
        className={`group flex flex-col justify-between rounded-xl border p-4 shadow-sm transition-colors ${
          isComplete
            ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-300'
            : isInProgress
            ? 'border-[#99F6E4] bg-[#F0FDFA]/40 hover:border-[#0F766E]'
            : 'border-[#E4E7EC] bg-white hover:border-[#0F766E] hover:bg-[#FAFCFC]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold font-mono tabular-nums ${
                isComplete
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
              }`}>
                {numLabel}
              </span>
              <h3 className="text-[14.5px] font-bold leading-snug text-[#111827] group-hover:text-[#0F766E] transition-colors truncate">
                {pattern.name}
              </h3>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!pattern.core && (
                <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-700">
                  Bonus
                </span>
              )}
              <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#4B5563]">
                W{pattern.week}
              </span>
            </div>
          </div>

          <div className="mt-2.5 min-h-[2.25rem]">
            {hideHints ? (
              <p className="text-xs italic text-amber-700">
                Quiz mode — open to test pattern recall.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#6B7280] line-clamp-2">
                {pattern.spotItWhen}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E4E7EC]">
          <div className="flex items-center justify-between text-[11px] tabular-nums">
            <div className="flex items-center gap-2 font-semibold">
              <span className="text-emerald-700">E {pattern.easyCount}</span>
              <span className="text-amber-700">M {pattern.mediumCount}</span>
              <span className="text-red-700">H {pattern.hardCount}</span>
            </div>
            <span className="font-semibold text-[#0F766E]">
              {pattern.problemCount} Qs →
            </span>
          </div>

          {isAuth && (
            <div className="mt-2 flex items-center gap-2.5">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#F1F3F6]">
                <div
                  className={`h-full rounded-full transition-all ${
                    isComplete ? 'bg-[#047857]' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={`shrink-0 text-[11px] font-semibold tabular-nums ${isComplete ? 'text-[#047857]' : 'text-[#4B5563]'}`}>
                {pattern.solvedCount}/{pattern.problemCount} ({pct}%)
              </span>
            </div>
          )}
        </div>
      </Link>
    );
  };

  const renderPatternRow = (pattern) => {
    const pct = pattern.problemCount > 0 ? Math.round((pattern.solvedCount / pattern.problemCount) * 100) : 0;
    const numLabel = String(pattern.displayOrder).padStart(2, '0');
    const detailUrl = hideHints ? `/patterns/${pattern.slug}?hideHints=1` : `/patterns/${pattern.slug}`;
    const isComplete = isAuth && pattern.problemCount > 0 && pattern.solvedCount === pattern.problemCount;

    return (
      <Link
        key={pattern.slug}
        to={detailUrl}
        className="group flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 transition-colors hover:bg-[#F8FAFC]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold font-mono tabular-nums ${
            isComplete
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
          }`}>
            {numLabel}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-semibold text-[#111827] group-hover:text-[#0F766E] transition-colors">
                {pattern.name}
              </span>
              <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#4B5563]">
                W{pattern.week}
              </span>
              {!pattern.core && (
                <span className="rounded-full border border-gray-200 bg-gray-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-700">
                  Bonus
                </span>
              )}
            </div>
            {!hideHints && (
              <p className="mt-0.5 hidden md:block truncate text-xs text-[#6B7280] max-w-xl">
                {pattern.spotItWhen}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pl-10 sm:pl-0 sm:justify-end sm:gap-4 shrink-0 tabular-nums">
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span className="text-emerald-700">E {pattern.easyCount}</span>
            <span className="text-amber-700">M {pattern.mediumCount}</span>
            <span className="text-red-700">H {pattern.hardCount}</span>
          </div>
          {isAuth ? (
            <div className="flex items-center gap-2 min-w-[125px] justify-end">
              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#F1F3F6]">
                <div
                  className={`h-full rounded-full ${isComplete ? 'bg-[#047857]' : 'bg-[#0F766E]'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className={`w-12 text-right text-[11px] font-semibold ${isComplete ? 'text-[#047857]' : 'text-[#4B5563]'}`}>
                {pattern.solvedCount}/{pattern.problemCount}
              </span>
            </div>
          ) : (
            <span className="text-xs font-semibold text-[#0F766E]">{pattern.problemCount} Qs</span>
          )}
          <svg
            className="hidden sm:block h-4 w-4 text-[#CBD2DC] group-hover:text-[#0F766E] transition-colors"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <path d="M8 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </Link>
    );
  };

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Pattern-wise Prep
              </h1>
              <span className="rounded-full border border-[#E4E7EC] bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#4B5563]">
                {patterns.length} patterns · {totalStats.total} curated Qs
              </span>
            </div>
            <p className="mt-1 text-sm text-[#4B5563]">
              Scan all patterns at a glance, then open any card for its full checklist, key idea, and progress tracker.
            </p>
          </div>

          {isAuth && (
            <div className="rounded-xl border border-[#E4E7EC] bg-white px-5 py-3.5 w-full md:w-72 shadow-sm">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-[#4B5563]">Overall Progress</span>
                <span className="font-bold tabular-nums text-[#0F766E]">
                  {totalStats.solved}/{totalStats.total} ({totalStats.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                <div
                  className="h-full rounded-full bg-[#0F766E] transition-all"
                  style={{ width: `${totalStats.pct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center gap-2.5 text-[11px] font-semibold tabular-nums">
                <span className="text-[#6B7280] font-medium">Pool:</span>
                <span className="text-emerald-700">E {totalStats.easy}</span>
                <span className="text-amber-700">M {totalStats.medium}</span>
                <span className="text-red-700">H {totalStats.hard}</span>
              </div>
            </div>
          )}
        </div>

        {/* Continue Learning Strip */}
        {continuePattern && !loading && (
          <Link
            to={hideHints ? `/patterns/${continuePattern.slug}?hideHints=1` : `/patterns/${continuePattern.slug}`}
            className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2.5 transition-colors hover:bg-[#E6FAF7]"
          >
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <span className="rounded-full bg-[#0F766E] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                {continuePattern.solvedCount > 0 ? 'Continue' : 'Start Here'}
              </span>
              <span className="truncate font-semibold text-[#111827]">
                {String(continuePattern.displayOrder).padStart(2, '0')}. {continuePattern.name}
              </span>
              <span className="hidden sm:inline tabular-nums text-[#4B5563]">
                ({continuePattern.solvedCount}/{continuePattern.problemCount} solved)
              </span>
            </div>
            <span className="text-xs font-semibold text-[#0F766E] whitespace-nowrap">
              Open checklist →
            </span>
          </Link>
        )}

        <section className="rounded-xl border border-[#E4E7EC] bg-white p-3.5 mb-5 shadow-sm">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex rounded-lg bg-[#F1F3F6] p-1 border border-[#E4E7EC]">
                {[
                  { key: 'PATTERNS', label: 'All Patterns' },
                  { key: 'PLAN', label: '6-Week Study Plan' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeTab === tab.key
                        ? 'bg-white text-[#0F766E] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'PATTERNS' && (
                <>
                  <div className="hidden sm:block h-5 w-px bg-[#E4E7EC]" />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: 'ALL', label: `All (${patterns.length})` },
                      { key: 'CORE', label: `Core (${totalStats.coreCount})` },
                      { key: 'BONUS', label: `Bonus (${totalStats.bonusCount})` },
                    ].map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setScopeFilter(s.key)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition-colors ${
                          scopeFilter === s.key
                            ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#4B5563] hover:text-[#111827]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={() => setHideHints((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  hideHints
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-[#CBD2DC] bg-white text-[#374151] hover:bg-[#F1F3F6]'
                }`}
                title="Hide pattern recognition hints to practice identifying patterns"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  {hideHints ? (
                    <>
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" strokeLinecap="round" strokeLinejoin="round" />
                      <line x1="1" y1="1" x2="23" y2="23" strokeLinecap="round" />
                    </>
                  ) : (
                    <>
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" strokeLinecap="round" strokeLinejoin="round" />
                      <circle cx="12" cy="12" r="3" />
                    </>
                  )}
                </svg>
                <span>{hideHints ? 'Quiz Mode: On' : 'Quiz Mode'}</span>
              </button>

              {activeTab === 'PATTERNS' && (
                <>
                  <div className="flex rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setViewMode('GRID')}
                      aria-label="Grid view"
                      title="Grid view"
                      className={`rounded-md p-1.5 transition-colors ${
                        viewMode === 'GRID' ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M3 4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1V4zM11 4a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V4zM3 12a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H4a1 1 0 01-1-1v-4zM11 12a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('LIST')}
                      aria-label="List view"
                      title="List view"
                      className={`rounded-md p-1.5 transition-colors ${
                        viewMode === 'LIST' ? 'bg-white text-[#0F766E] shadow-sm' : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                      </svg>
                    </button>
                  </div>

                  <input
                    type="text"
                    aria-label="Search patterns or problems"
                    placeholder="Search pattern or problem..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full sm:w-56 rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </>
              )}
            </div>
          </div>
        </section>

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs text-[#4B5563]">Loading patterns...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
        ) : activeTab === 'PATTERNS' ? (
          filteredPatterns.length === 0 ? (
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
              <p className="text-sm font-semibold text-[#111827]">No patterns or problems match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('ALL');
                  setSearch('');
                }}
                className="mt-3 text-xs font-semibold text-[#0F766E] underline hover:text-[#0D645E]"
              >
                Reset filters
              </button>
            </div>
          ) : viewMode === 'LIST' ? (
            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm divide-y divide-[#E4E7EC]">
              {filteredPatterns.map(renderPatternRow)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredPatterns.map(renderPatternCard)}
            </div>
          )
        ) : (
          <div className="space-y-8">
            {WEEK_INFO.map((w) => {
              const weekPatterns = patterns.filter((p) => p.week === w.week);
              const wTotal = weekPatterns.reduce((sum, p) => sum + p.problemCount, 0);
              const wSolved = weekPatterns.reduce((sum, p) => sum + p.solvedCount, 0);
              const wPct = wTotal > 0 ? Math.round((wSolved / wTotal) * 100) : 0;
              return (
                <section key={w.week}>
                  <div className="mb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-1">
                    <div>
                      <h2 className="text-base font-bold text-[#111827]">{w.title}</h2>
                      <p className="text-xs text-[#6B7280]">{w.target}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold tabular-nums text-[#0F766E]">
                        {isAuth ? `${wSolved}/${wTotal} solved (${wPct}%)` : `${wTotal} questions`}
                      </span>
                      {isAuth && (
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-[#E4E7EC]">
                          <div
                            className="h-full rounded-full bg-[#0F766E] transition-all"
                            style={{ width: `${wPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {weekPatterns.map(renderPatternCard)}
                  </div>
                </section>
              );
            })}

            <section className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-5">
              <h2 className="text-base font-bold text-[#0F766E]">Week 6 — Mixed Revision & Timed Practice</h2>
              <p className="mt-1 text-sm text-[#374151]">
                Turn on <strong>Quiz Mode</strong> above and solve 2 random problems a day under a 30–40 minute timer. Name the pattern and state time/space complexity before writing code, then revisit your weakest company track in{' '}
                <Link to="/companies" className="text-[#0F766E] font-semibold underline hover:text-[#0D645E]">
                  Company-wise Prep
                </Link>.
              </p>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};

export default PatternsPage;
