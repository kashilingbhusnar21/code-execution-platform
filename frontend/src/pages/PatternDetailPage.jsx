import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const getDifficultyBadge = (difficulty) => {
  switch (difficulty) {
    case 'EASY':
      return <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">Easy</span>;
    case 'MEDIUM':
      return <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">Medium</span>;
    case 'HARD':
      return <span className="inline-flex items-center rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300">Hard</span>;
    default:
      return <span className="text-xs text-slate-300">{difficulty}</span>;
  }
};

const DifficultyBar = ({ label, solved, total, textClass, barClass }) => {
  const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className={`font-semibold ${textClass}`}>{label}</span>
        <span className="text-slate-300 font-medium">{solved}/{total}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all ${barClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};

const PatternDetailPage = () => {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const [patterns, setPatterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [search, setSearch] = useState('');
  const [hideHints, setHideHints] = useState(searchParams.get('hideHints') === '1');
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.getAllPatterns();
        setPatterns(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading pattern detail:', err);
        setError('Could not load pattern details right now.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  const { pattern, prevPattern, nextPattern } = useMemo(() => {
    const idx = patterns.findIndex((p) => p.slug === slug);
    if (idx === -1) return { pattern: null, prevPattern: null, nextPattern: null };
    return {
      pattern: patterns[idx],
      prevPattern: idx > 0 ? patterns[idx - 1] : null,
      nextPattern: idx < patterns.length - 1 ? patterns[idx + 1] : null,
    };
  }, [patterns, slug]);

  const diffProgress = useMemo(() => {
    const list = pattern?.problems || [];
    const stats = {
      EASY: { solved: 0, total: 0 },
      MEDIUM: { solved: 0, total: 0 },
      HARD: { solved: 0, total: 0 },
    };
    list.forEach((p) => {
      if (stats[p.difficulty]) {
        stats[p.difficulty].total++;
        if (p.solved) stats[p.difficulty].solved++;
      }
    });
    return stats;
  }, [pattern]);

  const filteredProblems = useMemo(() => {
    const list = pattern?.problems || [];
    const q = search.trim().toLowerCase();
    return list
      .map((p, i) => ({ ...p, orderIndex: i + 1 }))
      .filter((p) => {
        if (statusFilter === 'SOLVED' && !p.solved) return false;
        if (statusFilter === 'UNSOLVED' && p.solved) return false;
        if (difficultyFilter && p.difficulty !== difficultyFilter) return false;
        if (q && !p.title.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [pattern, statusFilter, difficultyFilter, search]);

  const pct = pattern && pattern.problemCount > 0
    ? Math.round((pattern.solvedCount / pattern.problemCount) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <Link to="/patterns" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300">
            ← Back to all patterns
          </Link>
          {pattern && (
            <button
              type="button"
              onClick={() => setHideHints((prev) => !prev)}
              className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                hideHints
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
              }`}
            >
              {hideHints ? 'Hints Hidden (Quiz Mode)' : 'Hide Hints'}
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-300">Loading pattern checklist...</p>
          </div>
        ) : error || !pattern ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            {error || 'Pattern not found.'}
          </div>
        ) : (
          <>
            {/* Summary + Insight Card */}
            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 mb-6 backdrop-blur-xl shadow-xl shadow-black/20">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sm font-bold font-mono text-sky-300">
                      {String(pattern.displayOrder).padStart(2, '0')}
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">
                      {pattern.name}
                    </h1>
                    <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs font-medium text-slate-300">
                      Week {pattern.week}
                    </span>
                    {!pattern.core && (
                      <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-xs font-semibold uppercase text-violet-300">
                        Bonus
                      </span>
                    )}
                  </div>

                  {!hideHints ? (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">Spot it when</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-200">{pattern.spotItWhen}</p>
                      </div>
                      <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">Key idea</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-200">{pattern.keyIdea}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-amber-200">
                      Quiz Mode active — try stating why each problem fits this pattern and its time/space complexity before coding.
                    </div>
                  )}
                </div>

                {/* Tracking Panel */}
                <div className="w-full lg:w-72 shrink-0 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-slate-300">Pattern Progress</span>
                    <span className="font-bold text-cyan-300">
                      {isAuth ? `${pattern.solvedCount}/${pattern.problemCount} (${pct}%)` : `${pattern.problemCount} Questions`}
                    </span>
                  </div>
                  {isAuth ? (
                    <>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800 mb-4">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="space-y-2.5">
                        <DifficultyBar
                          label="Easy"
                          solved={diffProgress.EASY.solved}
                          total={diffProgress.EASY.total}
                          textClass="text-emerald-300"
                          barClass="bg-emerald-400"
                        />
                        <DifficultyBar
                          label="Medium"
                          solved={diffProgress.MEDIUM.solved}
                          total={diffProgress.MEDIUM.total}
                          textClass="text-amber-300"
                          barClass="bg-amber-400"
                        />
                        <DifficultyBar
                          label="Hard"
                          solved={diffProgress.HARD.solved}
                          total={diffProgress.HARD.total}
                          textClass="text-rose-300"
                          barClass="bg-rose-400"
                        />
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-xs text-slate-400">
                      <Link to="/login" className="text-cyan-400 underline hover:text-cyan-300">Sign in</Link> to track solved questions and difficulty progress.
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Filters */}
            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 mb-5 backdrop-blur-xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex rounded-xl bg-slate-950/80 p-1 border border-slate-800">
                  {['ALL', 'SOLVED', 'UNSOLVED'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                        statusFilter === key
                          ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {key === 'ALL' ? 'All' : key === 'SOLVED' ? 'Solved' : 'Unsolved'}
                    </button>
                  ))}
                </div>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
                >
                  <option value="">All Difficulties</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
                <input
                  type="text"
                  placeholder="Search problems in this pattern..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </section>

            {/* Checklist Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/30 backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800/80">
                  <thead className="bg-slate-950/80">
                    <tr>
                      <th className="w-12 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-400">#</th>
                      <th className="w-24 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Problem</th>
                      <th className="w-28 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Difficulty</th>
                      <th className="w-28 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredProblems.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                        <td className="px-5 py-3.5 text-xs font-mono text-slate-500">{p.orderIndex}</td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          {p.solved ? (
                            <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                              Solved
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/60 px-2.5 py-0.5 text-xs text-slate-400">
                              Todo
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/problems/${p.id}`}
                            className="text-sm font-semibold text-slate-100 hover:text-cyan-300 transition-colors"
                          >
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">{getDifficultyBadge(p.difficulty)}</td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <Link
                            to={`/problems/${p.id}`}
                            className={`inline-flex items-center rounded-lg border px-3 py-1 text-xs font-semibold transition-all ${
                              p.solved
                                ? 'border-slate-700 bg-slate-800/70 text-slate-300 hover:border-cyan-500/40 hover:text-white'
                                : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 hover:text-white'
                            }`}
                          >
                            {p.solved ? 'Review' : 'Solve →'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredProblems.length === 0 && (
                <p className="p-8 text-center text-sm text-slate-400">No problems match your filters.</p>
              )}
            </div>

            {/* Previous / Next Pattern Footer */}
            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {prevPattern ? (
                <Link
                  to={hideHints ? `/patterns/${prevPattern.slug}?hideHints=1` : `/patterns/${prevPattern.slug}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs hover:border-cyan-500/40 transition-all"
                >
                  <span className="text-slate-400 block">← Previous Pattern</span>
                  <span className="text-sm font-semibold text-white">
                    {String(prevPattern.displayOrder).padStart(2, '0')}. {prevPattern.name}
                  </span>
                </Link>
              ) : <div />}

              {nextPattern ? (
                <Link
                  to={hideHints ? `/patterns/${nextPattern.slug}?hideHints=1` : `/patterns/${nextPattern.slug}`}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 text-xs text-right hover:border-cyan-500/40 transition-all"
                >
                  <span className="text-slate-400 block">Next Pattern →</span>
                  <span className="text-sm font-semibold text-white">
                    {String(nextPattern.displayOrder).padStart(2, '0')}. {nextPattern.name}
                  </span>
                </Link>
              ) : <div />}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default PatternDetailPage;
