import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import DifficultyBadge from '../components/ui/DifficultyBadge';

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
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      {/* Public Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-[#111827] leading-none">CodeArena</span>
              <span className="text-[10px] font-medium text-[#0F766E] mt-0.5">by Kashiling Bhusnar</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#4B5563]" aria-label="Landing navigation">
            <Link to="/patterns" className="hover:text-[#111827] transition-colors">Placement Sheet</Link>
            <Link to="/companies" className="hover:text-[#111827] transition-colors">Companies</Link>
            <Link to="/mock-tests" className="hover:text-[#111827] transition-colors">Mock Tests</Link>
            <Link to="/leaderboard" className="hover:text-[#111827] transition-colors">Rankings</Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
            >
              Sign In
            </Link>
            <Link
              to="/login?mode=register"
              className="rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Editorial Hero with Static IDE Preview */}
        <section className="border-b border-[#E4E7EC] bg-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-[11px] font-semibold text-[#0F766E] mb-5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                <span>Campus Placement Beta · Free Access</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#111827] leading-[1.12]">
                Stop grinding 500+ random problems.{' '}
                <span className="text-[#0F766E]">Master the Placement Sheet.</span>
              </h1>

              <p className="mt-4 max-w-xl text-sm sm:text-base text-[#4B5563] leading-relaxed">
                One focused preparation workspace built for college placements: <span className="font-semibold text-[#111827]">20 core interview patterns</span>,{' '}
                <span className="font-semibold text-[#111827]">{totalCompanies} recruiter tracks</span>, timed Mock Assessments with CS MCQs + live coding, and monthly batch rankings.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  to="/login?mode=register"
                  className="rounded-lg bg-[#0F766E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0D645E] transition-colors"
                >
                  Start Free Now →
                </Link>
                <Link
                  to="/patterns"
                  className="rounded-lg border border-[#CBD2DC] bg-white px-5 py-2.5 text-sm font-semibold text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
                >
                  Explore the Sheet
                </Link>
              </div>

              <div className="mt-9 grid grid-cols-2 sm:grid-cols-4 gap-4 border-t border-[#E4E7EC] pt-6">
                {[
                  { value: '20', label: 'Core Patterns' },
                  { value: `${totalCompanies}`, label: 'Company Tracks' },
                  { value: `${mockTests.length || 6}`, label: 'Timed Mock Tests' },
                  { value: '3', label: 'Java · Py · C++' },
                ].map((item) => (
                  <div key={item.label}>
                    <p className="text-2xl font-bold tabular-nums text-[#111827]">{item.value}</p>
                    <p className="text-xs text-[#6B7280]">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Static Code Workspace Preview */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E4E7EC] bg-[#F1F3F6] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#111827]">1. Two Sum</span>
                    <DifficultyBadge difficulty="EASY" />
                  </div>
                  <span className="rounded border border-[#E4E7EC] bg-white px-2 py-0.5 font-mono text-[11px] text-[#4B5563]">Java 17</span>
                </div>
                <pre className="overflow-x-auto bg-white p-4 font-mono text-[12px] leading-relaxed text-[#111827]">
                  <code>{`class Solution {
    public int[] twoSum(int[] nums, int target) {
        Map<Integer, Integer> seen = new HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int need = target - nums[i];
            if (seen.containsKey(need)) {
                return new int[]{ seen.get(need), i };
            }
            seen.put(nums[i], i);
        }
        return new int[]{};
    }
}`}</code>
                </pre>
                <div className="flex items-center justify-between border-t border-[#E4E7EC] bg-[#ECFDF5] px-4 py-2.5 text-xs">
                  <span className="font-semibold text-[#047857]">✓ Accepted — All test cases passed</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#047857]">38 ms</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Real Recruiter Overlap Proof */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F766E]">
                  Real Recruiter Overlap
                </span>
                <h2 className="mt-1 text-2xl font-bold text-[#111827]">
                  Why this sheet covers what companies actually ask
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] max-w-2xl">
                  {totalAppearances > 0
                    ? `Across ${totalAppearances.toLocaleString()} recruiter-tagged question appearances from ${totalCompanies} companies, the same core patterns show up again and again.`
                    : `Every question in the sheet maps directly to real high-frequency interview patterns across ${totalCompanies} recruiters.`}
                </p>
              </div>
              <Link
                to="/companies"
                className="self-start lg:self-auto shrink-0 rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
              >
                Explore All {totalCompanies} Companies →
              </Link>
            </div>

            {featuredCompanies.length > 0 && (
              <div className="mb-6 flex flex-wrap gap-2">
                {featuredCompanies.map((c) => (
                  <Link
                    key={c.slug}
                    to={`/companies/${c.slug}`}
                    className="rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] px-3 py-1.5 text-xs font-medium text-[#111827] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors"
                  >
                    {c.name}
                    <span className="ml-1.5 tabular-nums text-[10px] text-[#6B7280]">{c.problemCount}</span>
                  </Link>
                ))}
                <span className="inline-flex items-center rounded-lg border border-dashed border-[#CBD2DC] bg-white px-3 py-1.5 text-xs font-medium text-[#0F766E]">
                  + More companies coming soon
                </span>
              </div>
            )}

            {topProblems.length > 0 && (
              <div className="overflow-x-auto rounded-lg border border-[#E4E7EC]">
                <table className="min-w-full divide-y divide-[#E4E7EC] text-xs">
                  <thead className="bg-[#F1F3F6] text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                    <tr>
                      <th className="px-4 py-3 text-left">Sheet Problem</th>
                      <th className="px-4 py-3 text-left">Difficulty</th>
                      <th className="px-4 py-3 text-left hidden sm:table-cell">Also Tagged At</th>
                      <th className="px-4 py-3 text-right">Recruiter Overlap</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC] bg-white">
                    {topProblems.map((p) => (
                      <tr key={p.problemId} className="hover:bg-[#F6F7F9] transition-colors">
                        <td className="px-4 py-3 font-semibold text-[#111827]">
                          <Link to={`/problems/${p.problemId}`} className="hover:text-[#0F766E]">
                            {p.title}
                          </Link>
                        </td>
                        <td className="px-4 py-3">
                          <DifficultyBadge difficulty={p.difficulty} />
                        </td>
                        <td className="px-4 py-3 text-[#4B5563] hidden sm:table-cell">
                          {p.topCompanies.join(' · ')}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="inline-flex rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-semibold tabular-nums text-[#0F766E]">
                            {p.companyCount}/{p.totalCompanies} companies
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <p className="mt-4 text-xs text-[#6B7280]">
              <span className="font-semibold text-[#111827]">Honest note:</span> No sheet can guarantee 100% of every interview — interviews repeat <span className="font-medium text-[#0F766E]">patterns</span>, not memorized code. Master these 20 patterns so unseen variations click.
            </p>
          </div>
        </section>

        {/* 4 Platform Pillars */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-[#111827]">Everything you need in one workspace</h2>
            <p className="mt-1 text-sm text-[#4B5563]">
              Stop juggling PDFs, Telegram links, and random spreadsheets before placement season.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                title: 'Pattern-wise Placement Sheet',
                badge: '6-Week Plan',
                desc: 'Follow 20 core interview patterns in order — with "Spot it when" cues, Quiz Mode (hide hints to test yourself), and progress tracking.',
                cta: 'Open Placement Sheet →',
                to: '/patterns',
              },
              {
                title: 'Company-wise Tracks (Free)',
                badge: `${totalCompanies} Recruiters`,
                desc: 'Separate prep checklists for TCS, Infosys, Accenture, Capgemini, Amazon, Microsoft, and more — no paywall blocking company lists.',
                cta: 'Browse Companies →',
                to: '/companies',
              },
              {
                title: 'Timed Mock Placement Tests',
                badge: 'MCQs + Coding',
                desc: 'Non-overlapping mocks combining Java, OOP, DBMS, SQL, OS, CN, Pseudocode & Aptitude with live-graded coding rounds and partial credit.',
                cta: 'Explore Mock Tests →',
                to: '/mock-tests',
              },
              {
                title: 'Rankings & Progress Tracking',
                badge: 'Monthly Reset',
                desc: 'Compete on fair Monthly and All-Time student leaderboards with Easy/Medium/Hard points, streaks, and a +5 first-attempt bonus.',
                cta: 'View Rankings →',
                to: '/leaderboard',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm"
              >
                <span className="self-start rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4B5563] mb-3">
                  {card.badge}
                </span>
                <h3 className="text-base font-bold text-[#111827]">{card.title}</h3>
                <p className="mt-2 text-xs sm:text-sm text-[#4B5563] leading-relaxed flex-1">{card.desc}</p>
                <Link to={card.to} className="mt-4 inline-flex text-xs font-semibold text-[#0F766E] hover:text-[#0D645E]">
                  {card.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* Mock Tests Preview */}
        {featuredMocks.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
              <div>
                <h2 className="text-2xl font-bold text-[#111827]">Try a timed mock test</h2>
                <p className="text-xs sm:text-sm text-[#4B5563] mt-1">
                  Fresh questions across tests. Real timer, scorecard breakdown, and leaderboard.
                </p>
              </div>
              <Link to="/mock-tests" className="text-xs font-semibold text-[#0F766E] hover:text-[#0D645E]">
                View All {mockTests.length} Mocks →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {featuredMocks.map((m) => (
                <div
                  key={m.slug}
                  className="flex flex-col rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm"
                >
                  <p className="text-[11px] font-semibold tabular-nums uppercase tracking-wide text-[#0F766E] mb-1.5">
                    {m.durationMinutes} min · {m.maxScore} pts
                  </p>
                  <h3 className="text-sm font-bold text-[#111827] leading-snug">{m.title}</h3>
                  <p className="mt-2 text-xs text-[#6B7280] flex-1">
                    {m.mcqCount} MCQs · {m.codingCount} Coding Qs
                  </p>
                  <Link
                    to="/mock-tests"
                    className="mt-4 inline-flex items-center justify-center rounded-lg border border-[#CBD2DC] bg-white py-2 text-xs font-semibold text-[#374151] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors"
                  >
                    Attempt Free →
                  </Link>
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-xs text-[#6B7280]">
              <span className="font-semibold text-[#111827]">+ More mock tests coming soon</span> — new company-style sets are added regularly based on student requests.
            </p>
          </section>
        )}

        {/* Leaderboard Teaser + Judge Strip */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">
                  {showLiveLeaderboard ? "This Month's Top Coders" : 'Fair Points System'}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {showLiveLeaderboard
                    ? `${leaderboard.periodLabel} · Resets monthly so late joiners can still hit #1`
                    : 'Points reward real difficulty and clean first attempts — never farming Easies.'}
                </p>
              </div>
              <Link to="/leaderboard" className="text-xs font-semibold text-[#0F766E] hover:text-[#0D645E]">
                Full Board →
              </Link>
            </div>

            {showLiveLeaderboard ? (
              <div className="overflow-x-auto rounded-lg border border-[#E4E7EC]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F1F3F6] text-[10px] uppercase tracking-wider text-[#4B5563]">
                    <tr>
                      <th className="px-3 py-2.5">Rank</th>
                      <th className="px-3 py-2.5">Student</th>
                      <th className="px-3 py-2.5 text-right">Solved</th>
                      <th className="px-3 py-2.5 text-right">1st-Try</th>
                      <th className="px-3 py-2.5 text-right">Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {topRanked.map((r) => (
                      <tr key={`${r.rank}-${r.userId}`} className="text-[#374151]">
                        <td className="px-3 py-2.5 font-semibold tabular-nums">#{r.rank}</td>
                        <td className="px-3 py-2.5 font-semibold text-[#111827]">{r.username}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{r.solvedCount}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums text-amber-700">{r.firstAttemptCount}</td>
                        <td className="px-3 py-2.5 text-right font-bold tabular-nums text-[#0F766E]">{r.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Easy Solved', pts: '+10 pts', cls: 'text-emerald-700 border-emerald-200 bg-emerald-50' },
                  { label: 'Medium Solved', pts: '+25 pts', cls: 'text-amber-700 border-amber-200 bg-amber-50' },
                  { label: 'Hard Solved', pts: '+50 pts', cls: 'text-red-700 border-red-200 bg-red-50' },
                  { label: '1st-Try Bonus', pts: '+5 pts', cls: 'text-[#0F766E] border-[#99F6E4] bg-[#F0FDFA]' },
                ].map((s) => (
                  <div key={s.label} className={`rounded-lg border p-3.5 text-center ${s.cls}`}>
                    <p className="text-lg font-bold tabular-nums">{s.pts}</p>
                    <p className="mt-0.5 text-[11px] font-medium text-[#4B5563]">{s.label}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#111827]">Real Live Code Judge</h2>
              <p className="mt-1 text-xs text-[#4B5563] leading-relaxed">
                Write, run against custom inputs, and submit against hidden test cases with instant verdicts and partial credit in mock tests.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Java 17', 'Python 3', 'C++17'].map((lang) => (
                  <span
                    key={lang}
                    className="rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] px-3.5 py-2 font-mono text-xs font-semibold text-[#111827]"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-medium text-[#4B5563]">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700">Hidden Test Cases</span>
              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[#0F766E]">Partial Credit</span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-700">Instant Verdicts</span>
            </div>
          </div>
        </section>

        {/* Coming Soon */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#0F766E]">
                What&apos;s Coming Next
              </span>
              <h2 className="mt-1 text-2xl font-bold text-[#111827]">Expanding inside the same platform</h2>
            </div>
            <p className="text-xs text-[#6B7280]">Built step by step based on what students ask for most.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-dashed border-[#CBD2DC] bg-white p-5">
              <span className="inline-flex rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4B5563]">
                Coming Soon
              </span>
              <h3 className="mt-3 text-base font-bold text-[#111827]">SQL Practice Arena</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Practice real interview queries — joins, subqueries, aggregations, and window functions — checked live against sample tables.
              </p>
            </div>
            <div className="rounded-xl border border-dashed border-[#CBD2DC] bg-white p-5">
              <span className="inline-flex rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4B5563]">
                Coming Soon
              </span>
              <h3 className="mt-3 text-base font-bold text-[#111827]">AI Mock Interview</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                Guided technical and HR practice rounds with follow-up questions and structured feedback before your real placement interview.
              </p>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
          <h2 className="text-center text-2xl font-bold text-[#111827] mb-6">Honest Questions, Honest Answers</h2>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-[#E4E7EC] bg-white overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#111827] hover:bg-[#F6F7F9]"
                  >
                    <span>{item.q}</span>
                    <span className="text-[#0F766E] font-bold shrink-0">{isOpen ? '−' : '+'}</span>
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#E4E7EC] px-5 py-4 text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Final CTA */}
        <section className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-4 pb-16">
          <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-8 sm:p-10 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-[#111827]">
              Ready to test where you stand?
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm text-[#4B5563]">
              Create your free account in 30 seconds and take the 45-minute Placement Diagnostic or dive straight into the Placement Sheet.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/login?mode=register"
                className="rounded-lg bg-[#0F766E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#0D645E] transition-colors"
              >
                Create Free Account
              </Link>
              <Link
                to="/mock-tests"
                className="rounded-lg border border-[#CBD2DC] bg-white px-6 py-2.5 text-sm font-semibold text-[#374151] hover:bg-[#F1F3F6]"
              >
                Browse Mock Tests
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E4E7EC] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-6 text-xs text-[#6B7280]">
          <p>
            <span className="font-bold text-[#111827]">CodeArena</span> · Built for campus placements by{' '}
            <span className="text-[#0F766E] font-medium">Kashiling Bhusnar</span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/patterns" className="hover:text-[#111827]">Placement Sheet</Link>
            <Link to="/companies" className="hover:text-[#111827]">Companies</Link>
            <Link to="/mock-tests" className="hover:text-[#111827]">Mocks</Link>
            <Link to="/leaderboard" className="hover:text-[#111827]">Rankings</Link>
            <Link to="/login" className="hover:text-[#111827]">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
