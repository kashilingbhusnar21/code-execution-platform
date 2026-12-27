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
        className={`group flex flex-col justify-between rounded-2xl border p-5 backdrop-blur-xl transition-all duration-200 hover:-translate-y-0.5 shadow-lg shadow-black/20 ${
          isComplete
            ? 'border-emerald-500/40 bg-emerald-950/20 hover:border-emerald-400/60'
            : 'border-slate-800/80 bg-slate-900/70 hover:border-cyan-500/50 hover:bg-slate-900/90'
        }`}
      >
        <div>
          {/* Card Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold font-mono ${
                isComplete
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-sky-500/30 bg-sky-500/15 text-sky-300'
              }`}>
                {numLabel}
              </span>
              <h3 className="text-[15px] font-bold leading-snug text-white group-hover:text-cyan-300 transition-colors truncate">
                {pattern.name}
              </h3>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {!pattern.core && (
                <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet-300">
                  Bonus
                </span>
              )}
              <span className="rounded-full border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                W{pattern.week}
              </span>
            </div>
          </div>

          {/* Clue line */}
          <div className="mt-3 min-h-[2.5rem]">
            {hideHints ? (
              <p className="text-xs italic text-amber-300/80">
                Hints hidden — open to test pattern recall.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-slate-300 line-clamp-2">
                {pattern.spotItWhen}
              </p>
            )}
          </div>
        </div>

        {/* Footer stats + progress */}
        <div className="mt-4 pt-3.5 border-t border-slate-800/70">
          <div className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 font-medium">
              <span className="text-emerald-300">E {pattern.easyCount}</span>
              <span className="text-amber-300">M {pattern.mediumCount}</span>
              <span className="text-rose-300">H {pattern.hardCount}</span>
            </div>
            <span className="font-semibold text-cyan-300 group-hover:translate-x-0.5 transition-transform">
              {pattern.problemCount} Qs →
            </span>
          </div>

          {isAuth && (
            <div className="mt-2.5">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-slate-400">
                  {isComplete ? 'Completed' : 'Progress'}
                </span>
                <span className={`font-semibold ${isComplete ? 'text-emerald-300' : 'text-slate-200'}`}>
                  {pattern.solvedCount}/{pattern.problemCount} ({pct}%)
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    isComplete
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-sky-500 to-cyan-400'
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
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Pattern-wise Prep
              </h1>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                {patterns.length} patterns · {totalStats.total} curated Qs
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Scan all patterns at a glance, then open any card for its full checklist, key idea, and progress tracker.
            </p>
          </div>

          {isAuth && (
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 px-5 py-3.5 w-full md:w-72 backdrop-blur-xl">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="font-medium text-slate-300">Overall Progress</span>
                <span className="font-bold text-cyan-300">
                  {totalStats.solved}/{totalStats.total} ({totalStats.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                  style={{ width: `${totalStats.pct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center gap-3 text-[11px] font-medium">
                <span className="text-emerald-300">Easy {totalStats.easy}</span>
                <span className="text-amber-300">Med {totalStats.medium}</span>
                <span className="text-rose-300">Hard {totalStats.hard}</span>
              </div>
            </div>
          )}
        </div>

        {/* Toolbar */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 mb-6 backdrop-blur-xl shadow-xl shadow-black/20">
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* View Switcher */}
              <div className="flex rounded-xl bg-slate-950/80 p-1 border border-slate-800">
                {[
                  { key: 'PATTERNS', label: 'All Patterns' },
                  { key: 'PLAN', label: '6-Week Study Plan' },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      activeTab === tab.key
                        ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {activeTab === 'PATTERNS' && (
                <>
                  <div className="hidden sm:block h-6 w-px bg-slate-800" />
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
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold border transition-all ${
                          scopeFilter === s.key
                            ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                            : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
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
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  hideHints
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                    : 'border-slate-700 bg-slate-950/70 text-slate-300 hover:text-white'
                }`}
              >
                {hideHints ? 'Hints Hidden (Quiz Mode)' : 'Hide Pattern Hints'}
              </button>
              {activeTab === 'PATTERNS' && (
                <input
                  type="text"
                  placeholder="Search pattern or problem..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full sm:w-64 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              )}
            </div>
          </div>
        </section>

        {/* Body */}
        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-300">Loading patterns...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">{error}</div>
        ) : activeTab === 'PATTERNS' ? (
          filteredPatterns.length === 0 ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-12 text-center">
              <p className="text-sm font-semibold text-white">No patterns or problems match your search.</p>
              <button
                type="button"
                onClick={() => {
                  setScopeFilter('ALL');
                  setSearch('');
                }}
                className="mt-3 text-xs font-semibold text-cyan-400 underline hover:text-cyan-300"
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
                      <h2 className="text-lg font-bold text-white">{w.title}</h2>
                      <p className="text-xs text-slate-400">{w.target}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-xs font-semibold text-cyan-300">
                        {isAuth ? `${wSolved}/${wTotal} solved (${wPct}%)` : `${wTotal} questions`}
                      </span>
                      {isAuth && (
                        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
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

            <section className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5">
              <h2 className="text-lg font-bold text-emerald-200">Week 6 — Mixed Revision & Timed Practice</h2>
              <p className="mt-1 text-sm text-slate-200">
                Turn on <strong>Hide Pattern Hints</strong> above and solve 2 random problems a day under a 30–40 minute timer. Name the pattern and state time/space complexity before writing code, then revisit your weakest company track in{' '}
                <Link to="/companies" className="text-cyan-300 underline hover:text-cyan-200">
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
