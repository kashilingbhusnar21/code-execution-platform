import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';

const DIFF_BADGE = {
  EASY: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  MEDIUM: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  HARD: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
};

const FAQ_ITEMS = [
  {
    q: 'Why a focused Placement Sheet instead of 1,000+ random questions?',
    a: 'Most students burn out browsing thousands of problems without knowing what actually shows up in campus drives. CodeArena focuses strictly on the core interview patterns and highest-frequency questions across major recruiters — so you finish the sheet with confidence instead of quitting halfway.',
  },
  {
    q: 'Are the Mock Placement Tests real previous papers?',
    a: 'No — we keep it honest. They are original, company-style timed practice mocks built with non-overlapping CS core MCQs (Java, OOP, DBMS, SQL, OS, CN, Pseudocode, Aptitude) plus live-graded coding rounds with partial credit.',
  },
  {
    q: 'Is CodeArena free to use right now?',
    a: 'Yes. Everything — the Pattern Sheet, all 37 Company Tracks, Timed Mock Tests, and Monthly Rankings — is free during our student beta.',
  },
];

export default function LandingPage() {
  const [mostAsked, setMostAsked] = useState(null);
  const [companies, setCompanies] = useState([]);
  const [mockTests, setMockTests] = useState([]);
  const [leaderboard, setLeaderboard] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      api.getMostAskedProblems(6),
      api.getAllCompanies(),
      api.getMockTests(),
      api.getLeaderboard('monthly'),
    ]).then(([askedRes, compRes, mockRes, lbRes]) => {
      if (!active) return;
      if (askedRes.status === 'fulfilled') setMostAsked(askedRes.value);
      if (compRes.status === 'fulfilled' && Array.isArray(compRes.value)) {
        setCompanies(compRes.value);
      }
      if (mockRes.status === 'fulfilled' && Array.isArray(mockRes.value)) {
        setMockTests(mockRes.value);
      }
      if (lbRes.status === 'fulfilled') setLeaderboard(lbRes.value);
    });
    return () => { active = false; };
  }, []);

  const totalCompanies = mostAsked?.totalCompanies || companies.length || 37;
  const totalAppearances = mostAsked?.totalAppearances || 0;
  const topProblems = mostAsked?.topProblems || [];
  const featuredCompanies = companies.slice(0, 14);
  const featuredMocks = mockTests.slice(0, 4);
  const topRanked = leaderboard?.entries?.slice(0, 5) || [];
  const showLiveLeaderboard = topRanked.length >= 3;

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 relative overflow-x-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.16),transparent_36%),radial-gradient(circle_at_20%_40%,rgba(16,185,129,0.10),transparent_34%),radial-gradient(circle_at_top_right,rgba(251,146,60,0.12),transparent_34%),linear-gradient(to_bottom,rgba(23,37,66,0.92),rgba(15,23,42,0.98))]" />

      {/* 1. Public Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-700/70 bg-slate-900/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-400">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-lg font-bold tracking-tight text-white leading-none">CodeArena</span>
              <span className="text-[10px] font-medium tracking-wide text-cyan-400/90 mt-0.5">
                by Kashiling Bhusnar
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <Link to="/patterns" className="hover:text-white transition-colors">Placement Sheet</Link>
            <Link to="/companies" className="hover:text-white transition-colors">Companies</Link>
            <Link to="/mock-tests" className="hover:text-white transition-colors">Mock Tests</Link>
            <Link to="/leaderboard" className="hover:text-white transition-colors">Rankings</Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="rounded-xl border border-slate-700 bg-slate-800/65 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-slate-500 hover:text-white transition-all"
            >
              Sign In
            </Link>
            <Link
              to="/login?mode=register"
              className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 transition-all"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* 2. Hero Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-12 sm:pt-20 sm:pb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-[11px] font-semibold text-cyan-300 mb-6">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Campus Placement Beta · Free Access</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1]">
            Stop Grinding 500+ Random Problems.{' '}
            <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-300 bg-clip-text text-transparent">
              Master the Placement Sheet.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-base text-slate-300 leading-relaxed">
            One focused preparation kit built for college placements: <span className="text-white font-semibold">20 core interview patterns</span>,{' '}
            <span className="text-white font-semibold">{totalCompanies} recruiter tracks</span>, timed Mock Assessments with CS MCQs + live coding, and monthly batch rankings.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/login?mode=register"
              className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-xl shadow-cyan-500/25 hover:brightness-110 transition-all"
            >
              Start Free Now →
            </Link>
            <Link
              to="/patterns"
              className="rounded-xl border border-slate-700 bg-slate-800/65 px-6 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-500/40 hover:text-cyan-200 transition-all"
            >
              Explore the Sheet
            </Link>
          </div>

          {/* Mini Trust Strip */}
          <div className="mx-auto mt-10 grid max-w-3xl grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { value: '20', label: 'Core Patterns', cls: 'text-cyan-300' },
              { value: `${totalCompanies}`, label: 'Company Tracks', cls: 'text-emerald-300' },
              { value: `${mockTests.length || 6}`, label: 'Timed Mock Tests', cls: 'text-amber-300' },
              { value: '3', label: 'Languages (Java · Py · C++)', cls: 'text-sky-300' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-700/70 bg-slate-800/60 px-4 py-3.5 backdrop-blur-xl"
              >
                <p className={`text-2xl font-extrabold ${item.cls}`}>{item.value}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-400">{item.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Proof Section — Real Recruiter Overlap */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-3xl border border-slate-700/70 bg-slate-800/65 p-6 sm:p-8 backdrop-blur-xl shadow-2xl shadow-black/30">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-300">
                  Real Recruiter Overlap
                </span>
                <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                  Why This Sheet Covers What Companies Actually Ask
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-400 max-w-2xl">
                  {totalAppearances > 0
                    ? `Across ${totalAppearances.toLocaleString()} recruiter-tagged question appearances from ${totalCompanies} companies, the same core patterns show up again and again.`
                    : `Every question in the sheet maps directly to real high-frequency interview patterns across ${totalCompanies} recruiters.`}
                </p>
              </div>
              <Link
                to="/companies"
                className="self-start lg:self-auto shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-all"
              >
                Explore All {totalCompanies} Companies →
              </Link>
            </div>

            {/* Company Chips */}
            {featuredCompanies.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-2">
                {featuredCompanies.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/companies/${c.slug}`}
                    className="rounded-lg border border-slate-800 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-cyan-500/40 hover:text-cyan-300 transition-colors"
                  >
                    {c.name}
                    <span className="ml-1.5 text-[10px] font-normal text-slate-400">{c.problemCount}</span>
                  </Link>
                ))}
                <span className="inline-flex items-center rounded-lg border border-dashed border-slate-600 bg-slate-900/50 px-3 py-1.5 text-xs font-medium text-cyan-300/90">
                  + More companies coming soon
                </span>
              </div>
            )}

            {/* Most Asked Live Table */}
            {topProblems.length > 0 && (
              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/75">
                <table className="min-w-full divide-y divide-slate-800/80 text-xs">
                  <thead className="bg-slate-900/90 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-4 py-3 text-left">Sheet Problem</th>
                      <th className="px-4 py-3 text-left">Difficulty</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Also Tagged At</th>
                      <th className="px-4 py-3 text-right">Recruiter Overlap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {topProblems.map((p) => (
                      <tr key={p.problemId} className="hover:bg-slate-800/60 transition-colors">
                        <td className="px-4 py-3 font-semibold text-white">
                          <Link to={`/problems/${p.problemId}`} className="hover:text-cyan-300">
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${DIFF_BADGE[p.difficulty] || 'border-slate-700 text-slate-300'}`}>
                            {p.difficulty}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-400 hidden sm:table-cell">
                          {p.topCompanies.join(' · ')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex rounded-full border border-sky-500/30 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                            {p.companyCount}/{p.totalCompanies} companies
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-4 text-[11px] text-slate-400">
              <span className="font-semibold text-slate-200">Honest note:</span> No sheet can guarantee 100% of every interview — interviews repeat <span className="text-cyan-300">patterns</span>, not memorized code. Master these 20 patterns so unseen variations click.
            </p>
          </div>
        </section>

        {/* 4. 4 Platform Pillars */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="text-center mb-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Everything You Need in One Place</h2>
            <p className="mt-1.5 text-sm text-slate-400">
              Stop juggling PDFs, Telegram links, and random spreadsheets before placement season.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              {
                title: 'Pattern-wise Placement Sheet',
                badge: '6-Week Plan',
                desc: 'Follow 20 core interview patterns in order — with "Spot it when" cues, Quiz Mode (hide hints to test yourself), and progress tracking.',
                cta: 'Open Placement Sheet →',
                to: '/patterns',
                accent: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
              },
              {
                title: 'Company-wise Tracks (Free)',
                badge: `${totalCompanies} Recruiters`,
                desc: 'Separate prep checklists for TCS, Infosys, Accenture, Capgemini, Amazon, Microsoft, and more — no expensive paywall blocking company lists.',
                cta: 'Browse Companies →',
                to: '/companies',
                accent: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
              },
              {
                title: 'Timed Mock Placement Tests',
                badge: 'MCQs + Coding',
                desc: 'Non-overlapping mocks combining Java, OOP, DBMS, SQL, OS, CN, Pseudocode & Aptitude with live-graded coding rounds and partial credit.',
                cta: 'Explore Mock Tests →',
                to: '/mock-tests',
                accent: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
              },
              {
                title: 'Rankings & Progress Tracking',
                badge: 'Monthly Reset',
                desc: 'Compete on fair Monthly and All-Time student leaderboards with Easy/Medium/Hard points, streaks, and a +5 first-attempt bonus.',
                cta: 'View Rankings →',
                to: '/leaderboard',
                accent: 'border-violet-500/30 bg-violet-500/10 text-violet-300',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="flex flex-col rounded-2xl border border-slate-700/70 bg-slate-800/65 p-6 backdrop-blur-xl hover:border-slate-700 transition-all"
              >
                <span className={`self-start rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-3 ${card.accent}`}>
                  {card.badge}
                </span>
                <h3 className="text-lg font-bold text-white">{card.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-slate-400 leading-relaxed flex-1">{card.desc}</p>
                <Link to={card.to} className="mt-4 inline-flex text-xs font-bold text-sky-300 hover:text-cyan-200">
                  {card.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Live Mock Tests Preview Strip */}
        {featuredMocks.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-white">Try a Timed Mock Test</h2>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Zero repeated questions across tests. Real timer, scorecard breakdown, and leaderboard.
                </p>
              </div>
              <Link to="/mock-tests" className="text-xs font-bold text-cyan-300 hover:text-cyan-200">
                View All {mockTests.length} Mocks →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredMocks.map((m) => (
                <div
                  key={m.slug}
                  className="flex flex-col rounded-2xl border border-slate-700/70 bg-slate-800/65 p-5 backdrop-blur-xl"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                    {m.durationMinutes} min · {m.maxScore} pts
                  </p>
                  <h3 className="text-sm font-bold text-white leading-snug">{m.title}</h3>
                  <p className="mt-2 text-[11px] text-slate-400 flex-1">
                    {m.mcqCount} MCQs · {m.codingCount} Coding Qs
                  </p>
                  <Link
                    to="/mock-tests"
                    className="mt-4 inline-flex items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 py-2 text-xs font-bold text-sky-200 hover:bg-sky-500/25 transition-colors"
                  >
                    Attempt Free →
                  </Link>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">
              <span className="font-semibold text-amber-300">+ More mock tests coming soon</span> — new company-style sets are added regularly based on student requests.
            </p>
          </section>
        )}

        {/* 6. Live Leaderboard Teaser / Fair Scoring Card + 7. Judge Strip */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 rounded-2xl border border-slate-700/70 bg-slate-800/65 p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {showLiveLeaderboard ? `This Month's Top Coders` : 'Fair Points System'}
                </h2>
                <p className="text-xs text-slate-400">
                  {showLiveLeaderboard
                    ? `${leaderboard.periodLabel} · Resets monthly so late joiners can still hit #1`
                    : 'Points reward real difficulty and clean first attempts — never farming Easies.'}
                </p>
              </div>
              <Link to="/leaderboard" className="text-xs font-semibold text-cyan-300 hover:text-cyan-200">
                Full Board →
              </Link>
            </div>

            {showLiveLeaderboard ? (
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/85 text-[10px] uppercase tracking-wider text-slate-400">
                    <tr>
                      <th className="px-3 py-2.5">Rank</th>
                      <th className="px-3 py-2.5">Student</th>
                      <th className="px-3 py-2.5 text-right">Solved</th>
                      <th className="px-3 py-2.5 text-right">1st-Try</th>
                      <th className="px-3 py-2.5 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {topRanked.map((r) => (
                      <tr key={`${r.rank}-${r.userId}`} className="text-slate-200">
                        <td className="px-3 py-2.5 font-bold">#{r.rank}</td>
                        <td className="px-3 py-2.5 font-semibold text-white">{r.username}</td>
                        <td className="px-3 py-2.5 text-right text-slate-300">{r.solvedCount}</td>
                        <td className="px-3 py-2.5 text-right text-amber-300">{r.firstAttemptCount}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-cyan-300">{r.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Easy Solved', pts: '+10 pts', cls: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' },
                  { label: 'Medium Solved', pts: '+25 pts', cls: 'text-amber-300 border-amber-500/30 bg-amber-500/10' },
                  { label: 'Hard Solved', pts: '+50 pts', cls: 'text-rose-300 border-rose-500/30 bg-rose-500/10' },
                  { label: '1st-Try Bonus', pts: '+5 pts', cls: 'text-cyan-300 border-cyan-500/30 bg-cyan-500/10' },
                ].map((s) => (
                  <div key={s.label} className={`rounded-xl border p-3.5 text-center ${s.cls}`}>
                    <p className="text-lg font-extrabold">{s.pts}</p>
                    <p className="mt-0.5 text-[10px] font-medium text-slate-300">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 7. Supported Languages / Judge Strip */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-700/70 bg-slate-800/65 p-6 backdrop-blur-xl flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-white">Real Live Code Judge</h2>
              <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                Write, run against custom inputs, and submit against hidden test cases with instant verdicts and partial credit in mock tests.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Java 17', 'Python 3', 'C++17'].map((lang) => (
                  <span
                    key={lang}
                    className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-100"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px] text-emerald-300">
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1">Hidden Test Cases</span>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-sky-300">Partial Credit</span>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-300">Instant Verdicts</span>
            </div>
          </div>
        </section>

        {/* Coming Soon */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                What&apos;s Coming Next
              </span>
              <h2 className="mt-1 text-2xl font-bold text-white">Expanding Inside the Same Platform</h2>
            </div>
            <p className="text-xs text-slate-400">
              Built step by step based on what students ask for most.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-dashed border-slate-600/80 bg-slate-800/45 p-5 backdrop-blur-xl">
              <span className="inline-flex rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Coming Soon
              </span>
              <h3 className="mt-3 text-base font-bold text-white">SQL Practice Arena</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-400 leading-relaxed">
                Practice real interview queries — joins, subqueries, aggregations, and window functions — checked live against sample tables.
              </p>
            </div>
            <div className="rounded-2xl border border-dashed border-slate-600/80 bg-slate-800/45 p-5 backdrop-blur-xl">
              <span className="inline-flex rounded-full border border-violet-500/30 bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-violet-300">
                Coming Soon
              </span>
              <h3 className="mt-3 text-base font-bold text-white">AI Mock Interview</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-400 leading-relaxed">
                Guided technical and HR practice rounds with follow-up questions and structured feedback before your real placement interview.
              </p>
            </div>
          </div>
        </section>

        {/* 8. FAQ */}
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12">
          <h2 className="text-center text-2xl font-bold text-white mb-6">Honest Questions, Honest Answers</h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-slate-700/70 bg-slate-800/65 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-white hover:bg-slate-800/40"
                  >
                    <span>{item.q}</span>
                    <span className="text-cyan-400 font-bold shrink-0">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-800/70 px-5 py-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 9. Final CTA */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-6 pb-16">
          <div className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-sky-500/15 via-slate-900/90 to-emerald-500/10 p-8 sm:p-10 text-center shadow-2xl">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              Ready to Test Where You Stand?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-slate-300">
              Create your free account in 30 seconds and take the 45-minute Placement Diagnostic or dive straight into the Placement Sheet.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login?mode=register"
                className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-7 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all"
              >
                Create Free Account
              </Link>
              <Link
                to="/mock-tests"
                className="rounded-xl border border-slate-700 bg-slate-900/75 px-6 py-3 text-sm font-semibold text-slate-200 hover:border-slate-500"
              >
                Browse Mock Tests
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-700/70 bg-slate-900/90">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-6 text-xs text-slate-400">
          <p>
            <span className="font-bold text-white">CodeArena</span> · Built for campus placements by{' '}
            <span className="text-cyan-400 font-medium">Kashiling Bhusnar</span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/patterns" className="hover:text-white">Placement Sheet</Link>
            <Link to="/companies" className="hover:text-white">Companies</Link>
            <Link to="/mock-tests" className="hover:text-white">Mocks</Link>
            <Link to="/leaderboard" className="hover:text-white">Rankings</Link>
            <Link to="/login" className="hover:text-white">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
