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

  const renderPatternCard = (pattern) => {
    const pct = pattern.problemCount > 0 ? Math.round((pattern.solvedCount / pattern.problemCount) * 100) : 0;
    const numLabel = String(pattern.displayOrder).padStart(2, '0');
    const detailUrl = hideHints ? `/patterns/${pattern.slug}?hideHints=1` : `/patterns/${pattern.slug}`;
    const isComplete = isAuth && pattern.problemCount > 0 && pattern.solvedCount === pattern.problemCount;

    return (
      <Link
        key={pattern.slug}
        to={detailUrl}
        className={`group flex flex-col justify-between rounded-xl border p-5 shadow-sm transition-colors ${
          isComplete
            ? 'border-emerald-200 bg-emerald-50/50 hover:border-emerald-300'
            : 'border-[#E4E7EC] bg-white hover:border-[#0F766E] hover:bg-[#FAFCFC]'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold font-mono tabular-nums ${
                isComplete
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
              }`}>
                {numLabel}
              </span>
              <h3 className="text-[15px] font-bold leading-snug text-[#111827] group-hover:text-[#0F766E] transition-colors truncate">
                {pattern.name}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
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

          <div className="mt-3 min-h-[2.5rem]">
            {hideHints ? (
              <p className="text-xs italic text-amber-700">
                Hints hidden — open to test pattern recall.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-[#4B5563] line-clamp-2">
                {pattern.spotItWhen}
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#E4E7EC]">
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
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-[#6B7280]">
                  {isComplete ? 'Completed' : 'Progress'}
                </span>
                <span className={`font-semibold tabular-nums ${isComplete ? 'text-emerald-700' : 'text-[#111827]'}`}>
                  {pattern.solvedCount}/{pattern.problemCount} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                <div
                  className={`h-full rounded-full transition-all ${
                    isComplete ? 'bg-emerald-600' : 'bg-[#0F766E]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          )}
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
              <div className="mt-2 flex items-center gap-3 text-[11px] font-semibold tabular-nums">
                <span className="text-emerald-700">Easy {totalStats.easy}</span>
                <span className="text-amber-700">Med {totalStats.medium}</span>
                <span className="text-red-700">Hard {totalStats.hard}</span>
              </div>
            </div>
          )}
        </div>

        <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 mb-6 shadow-sm">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-lg bg-[#F1F3F6] p-1 border border-[#E4E7EC]">
                {[
                  { key: 'PATTERNS', label: 'All Patterns' },
                  { key: 'PLAN', label: '6-Week Study Plan' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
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
                  <div className="hidden sm:block h-6 w-px bg-[#E4E7EC]" />
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: 'ALL', label: `All (${patterns.length})` },
                      { key: 'CORE', label: `Core ${totalStats.coreCount}` },
                      { key: 'BONUS', label: `Bonus (${totalStats.bonusCount})` },
                    ].map((s) => (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => setScopeFilter(s.key)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors ${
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

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => setHideHints((prev) => !prev)}
                className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  hideHints
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-[#CBD2DC] bg-white text-[#374151] hover:bg-[#F1F3F6]'
                }`}
              >
                {hideHints ? 'Hints Hidden (Quiz Mode)' : 'Hide Pattern Hints'}
              </button>
              {activeTab === 'PATTERNS' && (
                <input
                  type="text"
                  aria-label="Search patterns or problems"
                  placeholder="Search pattern or problem..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-64 rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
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
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                Turn on <strong>Hide Pattern Hints</strong> above and solve 2 random problems a day under a 30–40 minute timer. Name the pattern and state time/space complexity before writing code, then revisit your weakest company track in{' '}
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
