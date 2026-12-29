import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DifficultyBadge from '../components/ui/DifficultyBadge';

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

  const getDifficultyBadge = (difficulty) => <DifficultyBadge difficulty={difficulty} />;

  const company = detail?.company;
  const pct = company && company.problemCount > 0
    ? Math.round((company.solvedCount / company.problemCount) * 100)
    : 0;

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link to="/companies" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D645E] mb-4">
          <span>← Back to all companies</span>
        </Link>

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-[#4B5563]">Loading company checklist...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : company && (
          <>
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 mb-5 shadow-sm">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold text-[#111827]">{company.name} Prep Checklist</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                    <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 font-semibold text-[#0F766E]">
                      {company.problemCount} curated questions
                    </span>
                    <span className="text-emerald-700 font-semibold">Easy: {company.easyCount}</span>
                    <span className="text-amber-700 font-semibold">Medium: {company.mediumCount}</span>
                    <span className="text-red-700 font-semibold">Hard: {company.hardCount}</span>
                  </div>
                </div>
                {isAuth && (
                  <div className="w-full md:w-64">
                    <div className="flex items-center justify-between text-xs text-[#4B5563] mb-1.5">
                      <span>Completed</span>
                      <span className="font-bold tabular-nums text-[#0F766E]">{company.solvedCount} / {company.problemCount} ({pct}%)</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                      <div
                        className="h-full rounded-full bg-[#0F766E] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )}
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
                  aria-label="Search company problems"
                  placeholder="Search problems..."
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
                      <th className="w-24 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Status</th>
                      <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Title</th>
                      <th className="w-28 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Difficulty</th>
                      <th className="w-32 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Frequency</th>
                      <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">Topics</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {filteredProblems.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F6F7F9] transition-colors">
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
                          <Link to={`/problems/${p.id}`} className="text-sm font-semibold text-[#111827] hover:text-[#0F766E] transition-colors">
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">{getDifficultyBadge(p.difficulty)}</td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#F1F3F6]">
                              <div
                                className="h-full rounded-full bg-[#0F766E]"
                                style={{ width: `${Math.min(100, Math.max(0, p.frequency || 0))}%` }}
                              />
                            </div>
                            <span className="text-xs tabular-nums text-[#4B5563]">{Math.round(p.frequency || 0)}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {(p.topics || []).slice(0, 3).map((t) => (
                              <span key={t.id || t.name} className="rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[11px] text-[#4B5563]">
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
                <p className="p-8 text-center text-sm text-[#6B7280]">No problems match your filters.</p>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default CompanyDetailPage;
