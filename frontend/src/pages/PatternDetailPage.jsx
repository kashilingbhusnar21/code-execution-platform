import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DifficultyBadge from '../components/ui/DifficultyBadge';

const getDifficultyBadge = (difficulty) => <DifficultyBadge difficulty={difficulty} />;

const DifficultyBar = ({ label, solved, total, textClass, barClass }) => {
  const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className={`font-semibold ${textClass}`}>{label}</span>
        <span className="text-[#4B5563] font-medium tabular-nums">{solved}/{total}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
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
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between gap-4 mb-4">
          <Link to="/patterns" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D645E]">
            ← Back to all patterns
          </Link>
          {pattern && (
            <button
              type="button"
              onClick={() => setHideHints((prev) => !prev)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                hideHints
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-[#CBD2DC] bg-white text-[#374151] hover:bg-[#F1F3F6]'
              }`}
            >
              {hideHints ? 'Hints Hidden (Quiz Mode)' : 'Hide Hints'}
            </button>
          )}
        </div>

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs text-[#4B5563]">Loading pattern checklist...</p>
          </div>
        ) : error || !pattern ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error || 'Pattern not found.'}
          </div>
        ) : (
          <>
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 mb-5 shadow-sm">
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#99F6E4] bg-[#F0FDFA] text-sm font-bold font-mono tabular-nums text-[#0F766E]">
                      {String(pattern.displayOrder).padStart(2, '0')}
                    </span>
                    <h1 className="text-2xl font-bold text-[#111827]">
                      {pattern.name}
                    </h1>
                    <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-xs font-medium text-[#4B5563]">
                      Week {pattern.week}
                    </span>
                    {!pattern.core && (
                      <span className="rounded-full border border-gray-200 bg-gray-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-gray-700">
                        Bonus
                      </span>
                    )}
                  </div>

                  {!hideHints ? (
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E]">Spot it when</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#374151]">{pattern.spotItWhen}</p>
                      </div>
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Key idea</p>
                        <p className="mt-1 text-xs leading-relaxed text-[#374151]">{pattern.keyIdea}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                      Quiz Mode active — try stating why each problem fits this pattern and its time/space complexity before coding.
                    </div>
                  )}
                </div>

                <div className="w-full lg:w-72 shrink-0 rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] p-4">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#4B5563]">Pattern Progress</span>
                    <span className="font-bold tabular-nums text-[#0F766E]">
                      {isAuth ? `${pattern.solvedCount}/${pattern.problemCount} (${pct}%)` : `${pattern.problemCount} Questions`}
                    </span>
                  </div>
                  {isAuth ? (
                    <>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white mb-4">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="space-y-2.5">
                        <DifficultyBar
                          label="Easy"
                          solved={diffProgress.EASY.solved}
                          total={diffProgress.EASY.total}
                          textClass="text-emerald-700"
                          barClass="bg-emerald-600"
                        />
                        <DifficultyBar
                          label="Medium"
                          solved={diffProgress.MEDIUM.solved}
                          total={diffProgress.MEDIUM.total}
                          textClass="text-amber-700"
                          barClass="bg-amber-500"
                        />
                        <DifficultyBar
                          label="Hard"
                          solved={diffProgress.HARD.solved}
                          total={diffProgress.HARD.total}
                          textClass="text-red-700"
                          barClass="bg-red-600"
                        />
                      </div>
                    </>
                  ) : (
                    <p className="mt-2 text-xs text-[#6B7280]">
                      <Link to="/login" className="text-[#0F766E] font-semibold underline hover:text-[#0D645E]">Sign in</Link> to track solved questions and difficulty progress.
                    </p>
                  )}
                </div>
              </div>
            </section>

            <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 mb-5 shadow-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex rounded-lg bg-[#F1F3F6] p-1 border border-[#E4E7EC]">
                  {['ALL', 'SOLVED', 'UNSOLVED'].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setStatusFilter(key)}
                      className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                        statusFilter === key
                          ? 'bg-white text-[#0F766E] shadow-sm'
                          : 'text-[#6B7280] hover:text-[#111827]'
                      }`}
                    >
                      {key === 'ALL' ? 'All' : key === 'SOLVED' ? 'Solved' : 'Unsolved'}
                    </button>
                  ))}
                </div>
                <select
                  aria-label="Filter by difficulty"
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value)}
                  className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="">All Difficulties</option>
                  <option value="EASY">Easy</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HARD">Hard</option>
                </select>
                <input
                  type="text"
                  aria-label="Search problems in this pattern"
                  placeholder="Search problems in this pattern..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </section>

            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E4E7EC]">
                  <thead className="bg-[#F1F3F6]">
                    <tr>
                      <th className="w-12 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">#</th>
                      <th className="w-24 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Status</th>
                      <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Problem</th>
                      <th className="w-28 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Difficulty</th>
                      <th className="w-28 px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {filteredProblems.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F6F7F9] transition-colors">
                        <td className="px-5 py-3 text-xs font-mono tabular-nums text-[#6B7280]">{p.orderIndex}</td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          {p.solved ? (
                            <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              Solved
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[11px] text-[#6B7280]">
                              Todo
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <Link
                            to={`/problems/${p.id}`}
                            className="text-sm font-semibold text-[#111827] hover:text-[#0F766E] transition-colors"
                          >
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">{getDifficultyBadge(p.difficulty)}</td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <Link
                            to={`/problems/${p.id}`}
                            className={`inline-flex items-center rounded-lg border px-3 py-1 text-xs font-semibold transition-colors ${
                              p.solved
                                ? 'border-[#CBD2DC] bg-white text-[#374151] hover:border-[#0F766E] hover:text-[#0F766E]'
                                : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] hover:bg-[#0F766E] hover:text-white'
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
                <p className="p-8 text-center text-sm text-[#6B7280]">No problems match your filters.</p>
              )}
            </div>

            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              {prevPattern ? (
                <Link
                  to={hideHints ? `/patterns/${prevPattern.slug}?hideHints=1` : `/patterns/${prevPattern.slug}`}
                  className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-xs hover:border-[#0F766E] transition-colors shadow-sm"
                >
                  <span className="text-[#6B7280] block">← Previous Pattern</span>
                  <span className="text-sm font-semibold text-[#111827]">
                    {String(prevPattern.displayOrder).padStart(2, '0')}. {prevPattern.name}
                  </span>
                </Link>
              ) : <div />}

              {nextPattern ? (
                <Link
                  to={hideHints ? `/patterns/${nextPattern.slug}?hideHints=1` : `/patterns/${nextPattern.slug}`}
                  className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-xs text-right hover:border-[#0F766E] transition-colors shadow-sm"
                >
                  <span className="text-[#6B7280] block">Next Pattern →</span>
                  <span className="text-sm font-semibold text-[#111827]">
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
