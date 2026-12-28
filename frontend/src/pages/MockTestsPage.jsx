import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

const CATEGORIES = [
  { id: 'ALL', label: 'All Tests' },
  { id: 'DIAGNOSTIC', label: 'Diagnostic' },
  { id: 'SERVICE_BASED', label: 'Service-Based' },
  { id: 'PRODUCT_BASED', label: 'Product-Based' },
];

const CATEGORY_BADGE = {
  DIAGNOSTIC: { label: 'Diagnostic', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300' },
  SERVICE_BASED: { label: 'Service-Based', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' },
  PRODUCT_BASED: { label: 'Product-Based', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-300' },
};

const formatDuration = (secs) => {
  const s = Math.max(0, Math.round(secs || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, '0')}s`;
};

export default function MockTestsPage() {
  const navigate = useNavigate();
  const isAuth = api.isAuthenticated();
  const [tests, setTests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [category, setCategory] = useState('ALL');
  const [startingSlug, setStartingSlug] = useState('');

  // Leaderboard modal state
  const [lbOpen, setLbOpen] = useState(false);
  const [lbLoading, setLbLoading] = useState(false);
  const [lbData, setLbData] = useState(null);
  const [lbError, setLbError] = useState('');

  const loadTests = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getMockTests();
      setTests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load mock placement tests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTests();
  }, []);

  const filtered = useMemo(() => {
    if (category === 'ALL') return tests;
    return tests.filter((t) => t.category === category);
  }, [tests, category]);

  const totals = useMemo(() => {
    const mcqs = tests.reduce((sum, t) => sum + (t.mcqCount || 0), 0);
    const coding = tests.reduce((sum, t) => sum + (t.codingCount || 0), 0);
    return { mcqs, coding };
  }, [tests]);

  const handleStart = async (test) => {
    if (!isAuth) {
      navigate('/login?mode=register', { state: { from: { pathname: '/mock-tests' } } });
      return;
    }
    try {
      setStartingSlug(test.slug);
      setError('');
      const state = await api.startMockTest(test.slug);
      navigate(`/mock-tests/attempts/${state.attemptId}`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not start the mock test. Please try again.');
    } finally {
      setStartingSlug('');
    }
  };

  const openLeaderboard = async (slug) => {
    setLbOpen(true);
    setLbLoading(true);
    setLbError('');
    setLbData(null);
    try {
      const data = await api.getMockTestLeaderboard(slug);
      setLbData(data);
    } catch (err) {
      setLbError(err?.response?.data?.message || 'Failed to load leaderboard.');
    } finally {
      setLbLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.12),transparent_36%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_32%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <h1 className="text-3xl font-bold tracking-tight text-white">Mock Placement Tests</h1>
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-300">
                Zero Overlap Pool
              </span>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl">
              Simulate timed campus placement assessments with unique CS core MCQs, pseudocode dry-runs, aptitude, and real docker-graded coding rounds with partial credit.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-3 text-center backdrop-blur-xl">
              <p className="text-xl font-bold text-white">{tests.length || 6}</p>
              <p className="text-[11px] text-slate-400">Mock Tests</p>
            </div>
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-3 text-center backdrop-blur-xl">
              <p className="text-xl font-bold text-cyan-300">{totals.mcqs || 90}</p>
              <p className="text-[11px] text-slate-400">Unique MCQs</p>
            </div>
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 px-4 py-3 text-center backdrop-blur-xl">
              <p className="text-xl font-bold text-emerald-300">{totals.coding || 12}</p>
              <p className="text-[11px] text-slate-400">Coding Qs</p>
            </div>
          </div>
        </div>

        {/* Notice */}
        <div className="mb-6 rounded-2xl border border-slate-800/80 bg-slate-900/60 px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            <span className="font-semibold text-cyan-300">Fair Scoring Rules:</span>{' '}
            MCQs give +2 (0 negative marking). Coding uses partial credit based on test cases passed. Only your <span className="text-white font-semibold">first completed attempt</span> counts on each test leaderboard.
          </span>
          <span className="text-[11px] text-slate-500">Original practice mocks — not official company papers</span>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all border ${
                category === c.id
                  ? 'border-sky-400/50 bg-sky-500/20 text-white shadow-sm shadow-sky-500/15'
                  : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 rounded-2xl border border-slate-800/80 bg-slate-900/50 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((test) => {
              const badge = CATEGORY_BADGE[test.category] || CATEGORY_BADGE.SERVICE_BASED;
              const isResume = Boolean(test.activeAttemptId);
              const hasCompleted = test.userCompletedAttempts > 0;
              return (
                <div
                  key={test.slug}
                  className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-xl shadow-xl shadow-black/20 transition-all hover:border-slate-700"
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {test.companySlug && (
                        <Link
                          to={`/companies/${test.companySlug}`}
                          className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300"
                        >
                          {test.companySlug}
                        </Link>
                      )}
                    </div>
                    {isResume && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 animate-pulse">
                        In Progress
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-white leading-snug">{test.title}</h2>
                  <p className="mt-1.5 text-xs text-slate-400 leading-relaxed flex-1">{test.subtitle}</p>

                  {/* Metrics */}
                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-center">
                    <div>
                      <p className="text-sm font-bold text-white">{test.durationMinutes}m</p>
                      <p className="text-[10px] text-slate-500">Time</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-cyan-300">{test.mcqCount}</p>
                      <p className="text-[10px] text-slate-500">MCQs</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-emerald-300">{test.codingCount}</p>
                      <p className="text-[10px] text-slate-500">Coding</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-amber-300">{test.maxScore}</p>
                      <p className="text-[10px] text-slate-500">Points</p>
                    </div>
                  </div>

                  {/* Status row */}
                  <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                    <span>{test.participantCount} ranked student{test.participantCount === 1 ? '' : 's'}</span>
                    {hasCompleted && (
                      <span className="font-semibold text-emerald-300">
                        Best: {test.userBestScore}/{test.maxScore}
                      </span>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStart(test)}
                      disabled={startingSlug === test.slug}
                      className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-bold transition-all disabled:opacity-60 ${
                        isResume
                          ? 'bg-gradient-to-r from-amber-400 to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20 hover:brightness-110'
                          : 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110'
                      }`}
                    >
                      {startingSlug === test.slug
                        ? 'Starting...'
                        : isResume
                        ? 'Resume Attempt'
                        : hasCompleted
                        ? 'Retake (Practice)'
                        : 'Start Mock Test'}
                    </button>

                    {test.latestScorecardAttemptId && (
                      <Link
                        to={`/mock-tests/attempts/${test.latestScorecardAttemptId}/scorecard`}
                        className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"
                      >
                        Scorecard
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => openLeaderboard(test.slug)}
                      className="rounded-xl border border-slate-700 bg-slate-800/80 p-2.5 text-slate-300 hover:border-sky-500/40 hover:text-sky-300 transition-colors"
                      title="View Test Leaderboard"
                    >
                      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
                        <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
                      </svg>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/50 px-5 py-4 text-center">
          <span className="inline-flex rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Coming Soon
          </span>
          <p className="mt-2 text-sm font-semibold text-white">More mock tests coming soon</p>
          <p className="mt-0.5 text-xs text-slate-400">
            New company-style timed assessments with fresh MCQs and coding rounds are added regularly.
          </p>
        </div>
      </main>

      {/* Leaderboard Modal */}
      {lbOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setLbOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">{lbData?.testTitle || 'Test Leaderboard'}</h2>
                <p className="text-xs text-slate-400">
                  Ranked by first completed attempt — Score DESC, Time ASC. Emails stay private.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLbOpen(false)}
                className="rounded-lg border border-slate-800 p-1.5 text-slate-400 hover:text-white"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {lbLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading rankings...</div>
            ) : lbError ? (
              <div className="py-8 text-center text-xs text-rose-300">{lbError}</div>
            ) : !lbData || lbData.entries.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No completed attempts yet. Be the first to hit #1!
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="px-3 py-2.5">Rank</th>
                      <th className="px-3 py-2.5">Student</th>
                      <th className="px-3 py-2.5 text-right">MCQ</th>
                      <th className="px-3 py-2.5 text-right">Coding</th>
                      <th className="px-3 py-2.5 text-right">Total</th>
                      <th className="px-3 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {lbData.entries.map((row) => (
                      <tr
                        key={`${row.rank}-${row.userId}`}
                        className={row.isCurrentUser ? 'bg-sky-500/10 text-white font-semibold' : 'text-slate-300'}
                      >
                        <td className="px-3 py-2.5 font-bold">
                          {row.rank === 1 ? '🥇 #1' : row.rank === 2 ? '🥈 #2' : row.rank === 3 ? '🥉 #3' : `#${row.rank}`}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.username}
                          {row.isCurrentUser && (
                            <span className="ml-1.5 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] text-sky-300">You</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-cyan-300">{row.mcqScore}</td>
                        <td className="px-3 py-2.5 text-right text-emerald-300">{row.codingScore}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-white">{row.totalScore}/{row.maxScore}</td>
                        <td className="px-3 py-2.5 text-right text-slate-400">{formatDuration(row.timeTakenSeconds)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
