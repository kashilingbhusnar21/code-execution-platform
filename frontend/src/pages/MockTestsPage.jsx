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
  DIAGNOSTIC: { label: 'Diagnostic', cls: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' },
  SERVICE_BASED: { label: 'Service-Based', cls: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]' },
  PRODUCT_BASED: { label: 'Product-Based', cls: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]' },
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
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#111827]">Mock Placement Tests</h1>
              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#0F766E]">
                Unique Questions
              </span>
            </div>
            <p className="text-sm text-[#4B5563] max-w-2xl">
              Simulate timed campus placement assessments with unique CS core MCQs, pseudocode dry-runs, aptitude, and auto-graded coding rounds with partial credit.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-center shadow-sm">
              <p className="text-xl font-bold tabular-nums text-[#111827]">{tests.length || 6}</p>
              <p className="text-[11px] text-[#6B7280]">Mock Tests</p>
            </div>
            <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-center shadow-sm">
              <p className="text-xl font-bold tabular-nums text-[#0F766E]">{totals.mcqs || 90}</p>
              <p className="text-[11px] text-[#6B7280]">Unique MCQs</p>
            </div>
            <div className="rounded-xl border border-[#E4E7EC] bg-white px-4 py-3 text-center shadow-sm">
              <p className="text-xl font-bold tabular-nums text-[#047857]">{totals.coding || 12}</p>
              <p className="text-[11px] text-[#6B7280]">Coding Qs</p>
            </div>
          </div>
        </div>

        {/* Notice */}
        <div className="mb-6 rounded-xl border border-[#E4E7EC] bg-white px-4 py-2.5 text-xs text-[#4B5563] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 shadow-sm">
          <span>
            <span className="font-semibold text-[#0F766E]">Scoring Rules:</span>{' '}
            MCQs +2 (no negative marking) · Coding partial credit · Only your <span className="text-[#111827] font-semibold">first attempt</span> counts on the leaderboard.
          </span>
          <span className="text-[11px] text-[#6B7280] shrink-0">Original practice mocks · not official papers</span>
        </div>

        {/* Category Filter Tabs */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors border ${
                category === c.id
                  ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                  : 'border-[#E4E7EC] bg-white text-[#4B5563] hover:border-[#CBD2DC] hover:text-[#111827]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-64 rounded-xl border border-[#E4E7EC] bg-white animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((test) => {
              const badge = CATEGORY_BADGE[test.category] || CATEGORY_BADGE.SERVICE_BASED;
              const isResume = Boolean(test.activeAttemptId);
              const hasCompleted = test.userCompletedAttempts > 0;
              const isStartHere = test.category === 'DIAGNOSTIC' && !hasCompleted && !isResume;
              return (
                <div
                  key={test.slug}
                  className={`flex flex-col rounded-xl border p-5 shadow-sm transition-colors ${
                    isStartHere
                      ? 'border-[#99F6E4] bg-[#F0FDFA]/30 hover:border-[#0F766E]'
                      : 'border-[#E4E7EC] bg-white hover:border-[#CBD2DC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${badge.cls}`}>
                        {badge.label}
                      </span>
                      {test.companySlug && (
                        <Link
                          to={`/companies/${test.companySlug}`}
                          className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4B5563] hover:border-[#99F6E4] hover:text-[#0F766E]"
                        >
                          {test.companySlug}
                        </Link>
                      )}
                    </div>
                    {isResume ? (
                      <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                        In Progress
                      </span>
                    ) : isStartHere ? (
                      <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                        Start Here
                      </span>
                    ) : null}
                  </div>

                  <h2 className="text-base font-bold text-[#111827] leading-snug">{test.title}</h2>
                  <p className="mt-1.5 text-xs text-[#4B5563] leading-relaxed flex-1">{test.subtitle}</p>

                  {/* Metrics */}
                  <div className="mt-4 grid grid-cols-4 gap-2 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-2.5 text-center tabular-nums">
                    <div>
                      <p className="text-sm font-bold text-[#111827]">{test.durationMinutes}m</p>
                      <p className="text-[10px] text-[#6B7280]">Time</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#0F766E]">{test.mcqCount}</p>
                      <p className="text-[10px] text-[#6B7280]">MCQs</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#047857]">{test.codingCount}</p>
                      <p className="text-[10px] text-[#6B7280]">Coding</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#B45309]">{test.maxScore}</p>
                      <p className="text-[10px] text-[#6B7280]">Points</p>
                    </div>
                  </div>

                  {/* Status row */}
                  <div className="mt-3 flex items-center justify-between text-[11px] tabular-nums text-[#6B7280]">
                    <span>
                      {test.participantCount > 0
                        ? `${test.participantCount} ranked student${test.participantCount === 1 ? '' : 's'}`
                        : 'Be the first to rank'}
                    </span>
                    {hasCompleted && (
                      <span className="font-semibold text-[#047857]">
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
                      className={`flex-1 rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors disabled:opacity-60 ${
                        isResume
                          ? 'bg-[#B45309] hover:bg-[#92400E]'
                          : 'bg-[#0F766E] hover:bg-[#0D645E]'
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
                        className="rounded-lg border border-[#CBD2DC] bg-white px-3 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F3F6] transition-colors"
                      >
                        Scorecard
                      </Link>
                    )}

                    <button
                      type="button"
                      onClick={() => openLeaderboard(test.slug)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#CBD2DC] bg-white px-2.5 py-2 text-xs font-semibold text-[#4B5563] hover:border-[#99F6E4] hover:bg-[#F0FDFA] hover:text-[#0F766E] transition-colors shrink-0"
                      title="View Test Leaderboard"
                      aria-label={`View leaderboard for ${test.title}`}
                    >
                      <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
                        <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
                      </svg>
                      <span>Ranks</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 rounded-xl border border-dashed border-[#CBD2DC] bg-white px-5 py-4 text-center">
          <span className="inline-flex rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B45309]">
            Coming Soon
          </span>
          <p className="mt-2 text-sm font-semibold text-[#111827]">More mock tests coming soon</p>
          <p className="mt-0.5 text-xs text-[#6B7280]">
            New company-style timed assessments with fresh MCQs and coding rounds are added regularly.
          </p>
        </div>
      </main>

      {/* Leaderboard Modal */}
      {lbOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setLbOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div>
                <h2 className="text-lg font-bold text-[#111827]">{lbData?.testTitle || 'Test Leaderboard'}</h2>
                <p className="text-xs text-[#6B7280]">
                  Ranked by first completed attempt — Score DESC, Time ASC. Emails stay private.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLbOpen(false)}
                aria-label="Close leaderboard"
                className="rounded-lg border border-[#E4E7EC] p-1.5 text-[#6B7280] hover:bg-[#F1F3F6] hover:text-[#111827]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            {lbLoading ? (
              <div className="py-12 text-center text-xs text-[#6B7280]">Loading rankings...</div>
            ) : lbError ? (
              <div className="py-8 text-center text-xs text-[#B91C1C]">{lbError}</div>
            ) : !lbData || lbData.entries.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#6B7280]">
                No completed attempts yet. Be the first to hit #1!
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto rounded-lg border border-[#E4E7EC]">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="sticky top-0 bg-[#F8FAFC] text-[#6B7280] uppercase tracking-wider text-[10px] border-b border-[#E4E7EC]">
                    <tr>
                      <th className="px-3 py-2.5">Rank</th>
                      <th className="px-3 py-2.5">Student</th>
                      <th className="px-3 py-2.5 text-right">MCQ</th>
                      <th className="px-3 py-2.5 text-right">Coding</th>
                      <th className="px-3 py-2.5 text-right">Total</th>
                      <th className="px-3 py-2.5 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {lbData.entries.map((row) => (
                      <tr
                        key={`${row.rank}-${row.userId}`}
                        className={row.isCurrentUser ? 'bg-[#F0FDFA] text-[#111827] font-semibold' : 'text-[#374151] hover:bg-[#F8FAFC]'}
                      >
                        <td className="px-3 py-2.5 font-bold">
                          {row.rank === 1 ? '🥇 #1' : row.rank === 2 ? '🥈 #2' : row.rank === 3 ? '🥉 #3' : `#${row.rank}`}
                        </td>
                        <td className="px-3 py-2.5">
                          {row.username}
                          {row.isCurrentUser && (
                            <span className="ml-1.5 rounded bg-[#CCFBF1] px-1.5 py-0.5 text-[10px] font-semibold text-[#0F766E]">You</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#0F766E]">{row.mcqScore}</td>
                        <td className="px-3 py-2.5 text-right text-[#047857]">{row.codingScore}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-[#111827]">{row.totalScore}/{row.maxScore}</td>
                        <td className="px-3 py-2.5 text-right text-[#6B7280]">{formatDuration(row.timeTakenSeconds)}</td>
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
