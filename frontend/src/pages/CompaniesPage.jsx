import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const CATEGORY_META = {
  ALL: { label: 'All Companies', badge: 'text-[#0F766E] border-[#99F6E4] bg-[#F0FDFA]' },
  SERVICE_BASED: { label: 'Service-Based', badge: 'text-emerald-700 border-emerald-200 bg-emerald-50' },
  BIG_TECH: { label: 'Big Tech', badge: 'text-blue-700 border-blue-200 bg-blue-50' },
  INDIAN_TECH: { label: 'Indian Product', badge: 'text-amber-700 border-amber-200 bg-amber-50' },
  FINTECH: { label: 'Fintech & Enterprise', badge: 'text-gray-700 border-gray-200 bg-gray-100' },
};

const CompaniesPage = () => {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [search, setSearch] = useState('');
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.getAllCompanies();
        setCompanies(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading companies:', err);
        setError('Could not load company tracks right now.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = { ALL: companies.length, SERVICE_BASED: 0, BIG_TECH: 0, INDIAN_TECH: 0, FINTECH: 0 };
    companies.forEach((c) => {
      if (counts[c.category] !== undefined) counts[c.category]++;
    });
    return counts;
  }, [companies]);

  const filteredCompanies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return companies.filter((c) => {
      if (selectedCategory !== 'ALL' && c.category !== selectedCategory) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [companies, selectedCategory, search]);

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              Practice reported interview-style questions mapped to CodeArena&apos;s curated DSA pool, sorted by frequency.
            </p>
          </div>
          <Link
            to="/problems"
            className="self-start sm:self-auto rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
          >
            Browse All Problems
          </Link>
        </div>

        <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 mb-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors border ${
                    selectedCategory === key
                      ? 'border-[#0F766E] bg-[#0F766E] text-white'
                      : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#4B5563] hover:border-[#CBD2DC] hover:text-[#111827]'
                  }`}
                >
                  {meta.label} ({categoryCounts[key] ?? 0})
                </button>
              ))}
            </div>
            <div className="w-full lg:w-72">
              <input
                type="text"
                aria-label="Search companies"
                placeholder="Search company (e.g., TCS, Amazon)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
            </div>
          </div>
        </section>

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-[#4B5563]">Loading companies...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <p className="text-sm font-semibold text-[#111827]">No companies match your filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCompanies.map((company) => {
              const meta = CATEGORY_META[company.category] || CATEGORY_META.ALL;
              const pct = company.problemCount > 0
                ? Math.round((company.solvedCount / company.problemCount) * 100)
                : 0;
              return (
                <Link
                  key={company.slug}
                  to={`/companies/${company.slug}`}
                  className="group rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm transition-colors hover:border-[#0F766E] hover:bg-[#FAFCFC]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] text-xs font-bold text-[#111827]">
                        {company.name.charAt(0).toUpperCase()}
                      </span>
                      <h2 className="text-base font-bold text-[#111827] group-hover:text-[#0F766E] transition-colors truncate">
                        {company.name}
                      </h2>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs tabular-nums">
                    <span className="font-semibold text-[#111827]">{company.problemCount} Qs</span>
                    <span className="text-[#CBD2DC]">•</span>
                    <span className="font-medium text-emerald-700">E {company.easyCount}</span>
                    <span className="font-medium text-amber-700">M {company.mediumCount}</span>
                    <span className="font-medium text-red-700">H {company.hardCount}</span>
                  </div>

                  {isAuth && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] text-[#6B7280] mb-1">
                        <span>Checklist progress</span>
                        <span className="font-semibold tabular-nums text-[#0F766E]">
                          {company.solvedCount}/{company.problemCount} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F3F6]">
                        <div
                          className="h-full rounded-full bg-[#0F766E] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )}
                </Link>
              );
            })}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-dashed border-[#CBD2DC] bg-white px-5 py-4 text-center">
          <span className="inline-flex rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
            Coming Soon
          </span>
          <p className="mt-2 text-sm font-semibold text-[#111827]">More companies coming soon</p>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            Additional recruiter tracks and campus-drive question lists are being added regularly.
          </p>
        </div>
      </main>
    </div>
  );
};

export default CompaniesPage;
