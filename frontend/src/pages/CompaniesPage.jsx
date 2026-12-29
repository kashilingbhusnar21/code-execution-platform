import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import { getDailyQuote } from '../constants/motivationalQuotes';

const CATEGORY_META = {
  ALL: { label: 'All Companies', badge: 'text-[#0F766E] border-[#99F6E4] bg-[#F0FDFA]' },
  SERVICE_BASED: { label: 'Service-Based', badge: 'text-emerald-700 border-emerald-200 bg-emerald-50' },
  BIG_TECH: { label: 'Big Tech', badge: 'text-blue-700 border-blue-200 bg-blue-50' },
  INDIAN_TECH: { label: 'Indian Product', badge: 'text-amber-700 border-amber-200 bg-amber-50' },
  FINTECH: { label: 'Fintech & Enterprise', badge: 'text-gray-700 border-gray-200 bg-gray-100' },
};

const CompaniesPage = () => {
  const [companies, setCompanies] = useState([]);
  const [userProgress, setUserProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [progressFilter, setProgressFilter] = useState('ALL'); // 'ALL' | 'IN_PROGRESS' | 'NOT_STARTED'
  const [sortBy, setSortBy] = useState('MOST_QUESTIONS'); // 'MOST_QUESTIONS' | 'PROGRESS' | 'NAME_ASC' | 'LEAST_DONE'
  const [search, setSearch] = useState('');
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const [companyData, progressData] = await Promise.all([
          api.getAllCompanies(),
          isAuth ? api.getUserProgress().catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;
        setCompanies(Array.isArray(companyData) ? companyData : []);
        setUserProgress(progressData);
      } catch (err) {
        if (!active) return;
        console.error('Error loading companies:', err);
        setError('Could not load company tracks right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [isAuth]);

  const categoryCounts = useMemo(() => {
    const counts = { ALL: companies.length, SERVICE_BASED: 0, BIG_TECH: 0, INDIAN_TECH: 0, FINTECH: 0 };
    companies.forEach((c) => {
      if (counts[c.category] !== undefined) counts[c.category]++;
    });
    return counts;
  }, [companies]);

  const trackStats = useMemo(() => {
    const totalTracks = companies.length;
    const startedTracks = companies.filter((c) => (c.solvedCount || 0) > 0).length;
    const completedTracks = companies.filter(
      (c) => c.problemCount > 0 && (c.solvedCount || 0) >= c.problemCount
    ).length;
    return { totalTracks, startedTracks, completedTracks };
  }, [companies]);

  const uniqueSolvedStats = useMemo(() => {
    if (!userProgress) return null;
    const total = userProgress.totalProblems ?? 0;
    const solved = userProgress.solvedProblems ?? (userProgress.solvedProblemIds?.length || 0);
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return {
      total,
      solved,
      pct,
      easySolved: userProgress.difficultyStats?.EASY?.solved ?? 0,
      easyTotal: userProgress.difficultyStats?.EASY?.total ?? 0,
      medSolved: userProgress.difficultyStats?.MEDIUM?.solved ?? 0,
      medTotal: userProgress.difficultyStats?.MEDIUM?.total ?? 0,
      hardSolved: userProgress.difficultyStats?.HARD?.solved ?? 0,
      hardTotal: userProgress.difficultyStats?.HARD?.total ?? 0,
    };
  }, [userProgress]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = companies.filter((c) => {
      if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
      if (isAuth && progressFilter === 'IN_PROGRESS' && (c.solvedCount || 0) === 0) return false;
      if (isAuth && progressFilter === 'NOT_STARTED' && (c.solvedCount || 0) > 0) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });

    const getPct = (c) => (c.problemCount > 0 ? (c.solvedCount || 0) / c.problemCount : 0);

    return [...list].sort((a, b) => {
      if (sortBy === 'NAME_ASC') return a.name.localeCompare(b.name);
      if (sortBy === 'PROGRESS') return getPct(b) - getPct(a) || b.problemCount - a.problemCount;
      if (sortBy === 'LEAST_DONE') return getPct(a) - getPct(b) || b.problemCount - a.problemCount;
      return (b.problemCount || 0) - (a.problemCount || 0) || a.name.localeCompare(b.name);
    });
  }, [companies, selectedCategory, progressFilter, search, sortBy, isAuth]);

  const quote = useMemo(() => getDailyQuote(2), []);

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Page Heading */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Company-wise Prep
              </h1>
              <span className="rounded-full border border-[#E4E7EC] bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#4B5563]">
                {companies.length} companies
              </span>
            </div>
            <p className="mt-1 text-sm text-[#4B5563]">
              Pick a target company and practice curated interview questions sorted by frequency.
            </p>
          </div>
          <Link
            to="/problems"
            className="self-start sm:self-auto rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
          >
            All Problems
          </Link>
        </div>

        {/* 2-Column Layout: Sticky Left Summary + Dense Right List */}
        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 items-start">
          {/* Left Sticky Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            {/* Overall Progress Card */}
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
                Your Prep Summary
              </h2>

              {isAuth && uniqueSolvedStats ? (
                <div className="mt-3 space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between">
                      <div className="tabular-nums">
                        <span className="text-2xl font-bold text-[#111827]">{uniqueSolvedStats.solved}</span>
                        <span className="text-xs font-medium text-[#6B7280]"> / {uniqueSolvedStats.total} unique solved</span>
                      </div>
                      <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[11px] font-semibold tabular-nums text-[#0F766E]">
                        {uniqueSolvedStats.pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                      <div
                        className="h-full rounded-full bg-[#0F766E] transition-all"
                        style={{ width: `${uniqueSolvedStats.pct}%` }}
                      />
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-2 text-center tabular-nums">
                      <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/60 py-1.5">
                        <p className="text-[10px] font-semibold text-emerald-700">Easy</p>
                        <p className="text-xs font-bold text-[#111827]">{uniqueSolvedStats.easySolved}/{uniqueSolvedStats.easyTotal}</p>
                      </div>
                      <div className="rounded-lg border border-amber-200/80 bg-amber-50/60 py-1.5">
                        <p className="text-[10px] font-semibold text-amber-700">Med</p>
                        <p className="text-xs font-bold text-[#111827]">{uniqueSolvedStats.medSolved}/{uniqueSolvedStats.medTotal}</p>
                      </div>
                      <div className="rounded-lg border border-red-200/80 bg-red-50/60 py-1.5">
                        <p className="text-[10px] font-semibold text-red-700">Hard</p>
                        <p className="text-xs font-bold text-[#111827]">{uniqueSolvedStats.hardSolved}/{uniqueSolvedStats.hardTotal}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-[#E4E7EC] pt-3 tabular-nums">
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E4E7EC] px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">Started</p>
                      <p className="text-sm font-bold text-[#0F766E]">
                        {trackStats.startedTracks} / {trackStats.totalTracks}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#F8FAFC] border border-[#E4E7EC] px-3 py-2">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]">Completed</p>
                      <p className="text-sm font-bold text-[#047857]">
                        {trackStats.completedTracks} tracks
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-[#4B5563]">
                    Explore <span className="font-semibold tabular-nums text-[#111827]">{companies.length}</span> recruiter-mapped company lists sorted by interview frequency.
                  </p>
                  {!isAuth && (
                    <Link
                      to="/login"
                      className="inline-flex w-full items-center justify-center rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
                    >
                      Sign in to track progress
                    </Link>
                  )}
                </div>
              )}
            </section>

            {/* Category Quick Filter List */}
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-3.5 shadow-sm">
              <h2 className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Categories
              </h2>
              <div className="flex flex-row flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
                {Object.entries(CATEGORY_META).map(([key, meta]) => {
                  const active = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(key)}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                          : 'border-transparent text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827]'
                      }`}
                    >
                      <span className="truncate">{meta.label}</span>
                      <span className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                        active ? 'bg-white text-[#0F766E]' : 'bg-[#F1F3F6] text-[#6B7280]'
                      }`}>
                        {categoryCounts[key] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>

              {isAuth && (
                <div className="mt-3 border-t border-[#E4E7EC] pt-3">
                  <div className="flex rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-0.5 text-[11px] font-semibold">
                    {[
                      { id: 'ALL', label: 'All' },
                      { id: 'IN_PROGRESS', label: 'Started' },
                      { id: 'NOT_STARTED', label: 'New' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setProgressFilter(opt.id)}
                        className={`flex-1 rounded-md py-1 transition-colors ${
                          progressFilter === opt.id
                            ? 'bg-white text-[#0F766E] shadow-sm'
                            : 'text-[#6B7280] hover:text-[#111827]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>

            {/* Subtle Motivational Quote Card */}
            <section className="rounded-xl border border-[#E4E7EC] border-l-[3px] border-l-[#0F766E] bg-white px-4 py-3.5 shadow-sm">
              <p className="text-xs italic leading-relaxed text-[#374151]">
                &ldquo;{quote}&rdquo;
              </p>
            </section>
          </aside>

          {/* Right Column: Compact Toolbar + Dense Stacked Company Rows */}
          <div className="min-w-0 space-y-3">
            {/* Slim Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[#E4E7EC] bg-white p-3 shadow-sm">
              <div className="relative flex-1">
                <input
                  type="text"
                  aria-label="Search companies"
                  placeholder="Search company (e.g., TCS, Amazon)..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-1.5 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <select
                  aria-label="Sort companies"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] focus:border-[#0F766E] focus:outline-none"
                >
                  <option value="MOST_QUESTIONS">Most Questions</option>
                  <option value="NAME_ASC">Name A–Z</option>
                  {isAuth && <option value="PROGRESS">Highest Progress</option>}
                  {isAuth && <option value="LEAST_DONE">Least Completed</option>}
                </select>
                <span className="rounded-md border border-[#E4E7EC] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-[#4B5563] whitespace-nowrap">
                  {filteredCompanies.length} shown
                </span>
              </div>
            </div>

            {/* Grouped Compact Company List */}
            {loading ? (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center shadow-sm">
                <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
                <p className="mt-3 text-xs font-medium text-[#4B5563]">Loading companies...</p>
              </div>
            ) : error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {error}
              </div>
            ) : filteredCompanies.length === 0 ? (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center shadow-sm">
                <p className="text-sm font-semibold text-[#111827]">No companies match your filter.</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setProgressFilter('ALL');
                    setSearch('');
                  }}
                  className="mt-2.5 text-xs font-semibold text-[#0F766E] underline hover:text-[#0D645E]"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm divide-y divide-[#E4E7EC]">
                {filteredCompanies.map((company) => {
                  const meta = CATEGORY_META[company.category] || CATEGORY_META.ALL;
                  const pct = company.problemCount > 0
                    ? Math.round(((company.solvedCount || 0) / company.problemCount) * 100)
                    : 0;
                  const isDone = isAuth && company.problemCount > 0 && (company.solvedCount || 0) >= company.problemCount;

                  return (
                    <Link
                      key={company.slug}
                      to={`/companies/${company.slug}`}
                      className="group flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 transition-colors hover:bg-[#F8FAFC]"
                    >
                      {/* Company Name + Category */}
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold ${
                            isDone
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-[#E4E7EC] bg-[#F1F3F6] text-[#111827] group-hover:border-[#99F6E4] group-hover:bg-[#F0FDFA] group-hover:text-[#0F766E]'
                          }`}
                        >
                          {company.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-semibold text-[#111827] group-hover:text-[#0F766E] transition-colors">
                            {company.name}
                          </span>
                          <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                            {meta.label}
                          </span>
                        </div>
                      </div>

                      {/* Difficulty split + Total + Progress + Chevron */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pl-11 sm:pl-0 sm:justify-end sm:gap-4 shrink-0 tabular-nums">
                        <div className="flex items-center gap-2 text-[11px] font-medium">
                          <span className="text-emerald-700">E {company.easyCount}</span>
                          <span className="text-amber-700">M {company.mediumCount}</span>
                          <span className="text-red-700">H {company.hardCount}</span>
                          <span className="text-[#CBD2DC]">·</span>
                          <span className="font-semibold text-[#111827]">{company.problemCount} Qs</span>
                        </div>

                        {isAuth && (
                          <div className="flex items-center gap-2 min-w-[120px] justify-end">
                            <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#F1F3F6]">
                              <div
                                className={`h-full rounded-full transition-all ${isDone ? 'bg-[#047857]' : 'bg-[#0F766E]'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className={`w-14 text-right text-[11px] font-semibold ${isDone ? 'text-[#047857]' : 'text-[#4B5563]'}`}>
                              {company.solvedCount || 0}/{company.problemCount}
                            </span>
                          </div>
                        )}

                        <svg
                          className="hidden sm:block h-4 w-4 text-[#CBD2DC] transition-colors group-hover:text-[#0F766E]"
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
                })}
              </div>
            )}

            <div className="rounded-xl border border-dashed border-[#CBD2DC] bg-white px-4 py-3 text-center">
              <span className="inline-flex rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
                Coming Soon
              </span>
              <p className="mt-1 text-xs text-[#6B7280]">
                More recruiter tracks and campus-drive question lists are added regularly.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default CompaniesPage;
