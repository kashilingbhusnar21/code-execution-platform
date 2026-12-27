import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const CompanyDetailPage = () => {
  const { slug } = useParams();
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [search, setSearch] = useState('');
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.getCompanyProblems(slug);
        setDetail(data);
      } catch (err) {
        console.error('Error loading company problems:', err);
        setError('Company track not found.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug]);

  const filteredProblems = useMemo(() => {
    const list = detail?.problems || [];
    const q = search.trim().toLowerCase();
    return list.filter((p) => {
      if (statusFilter === 'SOLVED' && !p.solved) return false;
      if (statusFilter === 'UNSOLVED' && p.solved) return false;
      if (difficultyFilter && p.difficulty !== difficultyFilter) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [detail, statusFilter, difficultyFilter, search]);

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

  const company = detail?.company;
  const pct = company && company.problemCount > 0
    ? Math.round((company.solvedCount / company.problemCount) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/companies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:text-cyan-300 mb-4">
          <span>← Back to all companies</span>
        </Link>

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center backdrop-blur-xl">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-slate-300">Loading company checklist...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            {error}
          </div>
        ) : company && (
          <>
            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 mb-6 backdrop-blur-xl shadow-xl shadow-black/20">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white">{company.name} Prep Checklist</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-semibold text-sky-300">
                      {company.problemCount} curated questions
                    </span>
                    <span className="text-emerald-300 font-medium">Easy: {company.easyCount}</span>
                    <span className="text-amber-300 font-medium">Medium: {company.mediumCount}</span>
                    <span className="text-rose-300 font-medium">Hard: {company.hardCount}</span>
                  </div>
                </div>
                {isAuth && (
                  <div className="w-full md:w-64">
                    <div className="flex items-center justify-between text-xs text-slate-300 mb-1.5">
                      <span>Completed</span>
                      <span className="font-bold text-cyan-300">{company.solvedCount} / {company.problemCount} ({pct}%)</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 mb-6 backdrop-blur-xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  placeholder="Search problems..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </section>

            <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/30 backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800/80">
                  <thead className="bg-slate-950/80">
                    <tr>
                      <th className="w-20 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Status</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Title</th>
                      <th className="w-28 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Difficulty</th>
                      <th className="w-28 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Frequency</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Topics</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredProblems.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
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
                          <Link to={`/problems/${p.id}`} className="text-sm font-semibold text-slate-100 hover:text-cyan-300 transition-colors">
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">{getDifficultyBadge(p.difficulty)}</td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-cyan-400"
                                style={{ width: `${Math.min(100, Math.max(0, p.frequency || 0))}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-300">{Math.round(p.frequency || 0)}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex flex-wrap gap-1.5">
                            {(p.topics || []).slice(0, 3).map((t) => (
                              <span key={t.id || t.name} className="rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[11px] text-slate-300">
                                {t.name}
                              </span>
                            ))}
                          </div>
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
          </>
        )}
      </main>
    </div>
  );
};

export default CompanyDetailPage;
