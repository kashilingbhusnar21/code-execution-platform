import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const CATEGORY_META = {
  ALL: { label: 'All Companies', badge: 'text-sky-300 border-sky-500/30 bg-sky-500/10' },
  SERVICE_BASED: { label: 'Service-Based', badge: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' },
  BIG_TECH: { label: 'Big Tech', badge: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' },
  INDIAN_TECH: { label: 'Indian Product', badge: 'text-amber-300 border-amber-500/30 bg-amber-500/10' },
  FINTECH: { label: 'Fintech & Enterprise', badge: 'text-violet-300 border-violet-500/30 bg-violet-500/10' },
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
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Company-wise Prep
              </h1>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                {companies.length} companies
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Practice reported interview-style questions mapped to CodeArena&apos;s curated DSA pool, sorted by frequency.
            </p>
          </div>
          <Link
            to="/problems"
            className="self-start sm:self-auto rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:text-white transition-all"
          >
            Browse All Problems
          </Link>
        </div>

        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 sm:p-5 mb-6 backdrop-blur-xl shadow-xl shadow-black/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORY_META).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedCategory(key)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                    selectedCategory === key
                      ? 'border-sky-400/50 bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-md'
                      : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white'
                  }`}
                >
                  {meta.label} ({categoryCounts[key] ?? 0})
                </button>
              ))}
            </div>
            <div className="w-full lg:w-72">
              <input
                type="text"
                placeholder="Search company (e.g., TCS, Amazon)..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center backdrop-blur-xl">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-slate-300">Loading companies...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            {error}
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center">
            <p className="text-sm font-semibold text-white">No companies match your filter.</p>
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
                  className="group rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-xl transition-all hover:border-cyan-500/50 hover:bg-slate-900/90 hover:-translate-y-0.5 shadow-lg shadow-black/20"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                      {company.name}
                    </h2>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.badge}`}>
                      {meta.label}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-200">{company.problemCount} Qs</span>
                    <span className="text-slate-600">•</span>
                    <span className="text-emerald-300">E {company.easyCount}</span>
                    <span className="text-amber-300">M {company.mediumCount}</span>
                    <span className="text-rose-300">H {company.hardCount}</span>
                  </div>

                  {isAuth && (
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                        <span>Checklist progress</span>
                        <span className="font-semibold text-cyan-300">
                          {company.solvedCount}/{company.problemCount} ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-sky-500 to-emerald-400 transition-all"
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

        <div className="mt-6 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/50 px-5 py-4 text-center">
          <span className="inline-flex rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
            Coming Soon
          </span>
          <p className="mt-2 text-sm font-semibold text-white">More companies coming soon</p>
          <p className="mt-0.5 text-xs text-slate-400">
            Additional recruiter tracks and campus-drive question lists are being added regularly.
          </p>
        </div>
      </main>
    </div>
  );
};

export default CompaniesPage;
