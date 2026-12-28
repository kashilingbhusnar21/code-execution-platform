import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DsaProgressCard from '../components/DsaProgressCard';
import FeedbackModal from '../components/FeedbackModal';

const STATUS_META = {
  ACCEPTED: { label: 'Accepted', tone: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300' },
  SUCCESS: { label: 'Accepted', tone: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300' },
  WRONG_ANSWER: { label: 'Wrong Answer', tone: 'border-rose-500/30 bg-rose-500/15 text-rose-300' },
  COMPILE_ERROR: { label: 'Compile Error', tone: 'border-rose-500/30 bg-rose-500/15 text-rose-300' },
  COMPILATION_ERROR: { label: 'Compile Error', tone: 'border-rose-500/30 bg-rose-500/15 text-rose-300' },
  RUNTIME_ERROR: { label: 'Runtime Error', tone: 'border-rose-500/30 bg-rose-500/15 text-rose-300' },
  TIME_LIMIT_EXCEEDED: { label: 'Time Limit Exceeded', tone: 'border-amber-500/30 bg-amber-500/15 text-amber-300' },
  TIMEOUT: { label: 'Timeout', tone: 'border-amber-500/30 bg-amber-500/15 text-amber-300' },
  PENDING: { label: 'Pending', tone: 'border-sky-500/30 bg-sky-500/15 text-sky-300' },
  RUNNING: { label: 'Running', tone: 'border-sky-500/30 bg-sky-500/15 text-sky-300' },
  ERROR: { label: 'Error', tone: 'border-rose-500/30 bg-rose-500/15 text-rose-300' },
};

const LANGUAGE_META = {
  java: { label: 'Java 17', short: 'JV', dot: 'bg-orange-400', bar: 'bg-orange-400', pill: 'border-orange-500/30 bg-orange-500/10 text-orange-200' },
  python: { label: 'Python 3', short: 'PY', dot: 'bg-sky-400', bar: 'bg-sky-400', pill: 'border-sky-500/30 bg-sky-500/10 text-sky-200' },
  cpp: { label: 'C++', short: 'C++', dot: 'bg-violet-400', bar: 'bg-violet-400', pill: 'border-violet-500/30 bg-violet-500/10 text-violet-200' },
};

const AVAILABLE_LANGUAGES = ['java', 'python', 'cpp'];

export default function HomePage() {
  const [user, setUser] = useState(() => api.getUser());
  const [userInfo, setUserInfo] = useState(null);
  const [problems, setProblems] = useState([]);
  const [userProgress, setUserProgress] = useState(null);
  const [history, setHistory] = useState([]);
  const [myStanding, setMyStanding] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [problemsData, progressData, historyData, leaderboardData] = await Promise.allSettled([
        api.getAllProblems(),
        api.getUserProgress(),
        api.getHistory(),
        api.getLeaderboard('monthly'),
      ]);

      if (problemsData.status === 'fulfilled') {
        setProblems(Array.isArray(problemsData.value) ? problemsData.value : []);
      }
      if (progressData.status === 'fulfilled') {
        setUserProgress(progressData.value);
      }
      if (historyData.status === 'fulfilled') {
        setHistory(Array.isArray(historyData.value) ? historyData.value : []);
      }
      if (leaderboardData.status === 'fulfilled') {
        setMyStanding(leaderboardData.value?.myEntry || null);
      }

      try {
        const uInfo = await api.getUserInfo();
        setUserInfo(uInfo);
      } catch {
        // Fallback to localStorage user
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Find problems map for title resolution
  const problemsMap = React.useMemo(() => {
    const map = new Map();
    problems.forEach((p) => map.set(p.id, p));
    return map;
  }, [problems]);

  // Solved set & Attempting count
  const solvedSet = React.useMemo(() => {
    return new Set((userProgress?.solvedProblemIds || []).map(String));
  }, [userProgress]);

  const attemptingCount = React.useMemo(() => {
    const attempting = new Set(
      history
        .map((h) => h.problemId)
        .filter((id) => id != null && !solvedSet.has(String(id)))
    );
    return attempting.size;
  }, [history, solvedSet]);

  // Last attempted unsolved problem to "Jump Back In"
  const continueProblem = React.useMemo(() => {
    for (const h of history) {
      if (h.problemId && !solvedSet.has(String(h.problemId))) {
        const p = problemsMap.get(h.problemId);
        if (p) return { problem: p, lastAttempt: h };
      }
    }
    // If all attempted are solved, recommend the first unsolved problem
    const firstUnsolved = problems.find((p) => !solvedSet.has(String(p.id)));
    if (firstUnsolved) return { problem: firstUnsolved, lastAttempt: null };
    return null;
  }, [history, solvedSet, problems, problemsMap]);

  // Top languages used in submissions
  const topLanguages = React.useMemo(() => {
    const counts = {};
    history.forEach((h) => {
      const lang = (h.language || 'java').toLowerCase();
      counts[lang] = (counts[lang] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [history]);

  // Acceptance metrics
  const totalSubmissions = history.length;
  const acceptedCount = history.filter((h) => h.status === 'ACCEPTED' || h.status === 'SUCCESS').length;
  const acceptanceRate = totalSubmissions > 0 ? Math.round((acceptedCount / totalSubmissions) * 100) : 0;

  const formatDate = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return String(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const getStatusBadge = (status) => {
    const meta = STATUS_META[status] || {
      label: String(status || 'Unknown').replace(/_/g, ' '),
      tone: 'border-slate-700 bg-slate-800 text-slate-300',
    };
    return (
      <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.tone}`}>
        <span>{meta.label}</span>
      </span>
    );
  };

  const streak = userInfo?.streakCount ?? user?.streakCount ?? 0;
  const username = userInfo?.username || user?.username || 'Developer';
  const email = userInfo?.email || user?.email || '';
  const role = userInfo?.role || user?.role || 'USER';
  const solvedCount = userProgress?.solvedProblems || (userProgress?.solvedProblemIds?.length || 0);
  const totalPool = problems.length;

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      {/* Background radial atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />

      {/* Navigation Header */}
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Hero Greeting */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Welcome back, {username}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300 shadow-sm shadow-orange-500/10">
                <span>🔥</span>
                <span>{streak} Day Streak</span>
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Track your DSA problem solving, coding progress, and recent submission outcomes.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/problems"
              className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs sm:text-sm font-semibold text-sky-200 shadow-sm hover:border-sky-400 hover:bg-sky-500/20 transition-all"
            >
              <svg className="h-4 w-4 text-sky-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
              </svg>
              <span>DSA Library</span>
            </Link>

            <Link
              to="/editor"
              className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs sm:text-sm font-semibold text-cyan-200 shadow-lg shadow-cyan-500/15 hover:border-cyan-400 hover:bg-cyan-500/25 transition-all"
            >
              <svg className="h-4 w-4 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                <line x1="8" y1="21" x2="16" y2="21" />
                <line x1="12" y1="17" x2="12" y2="21" />
              </svg>
              <span>Open Editor</span>
            </Link>
          </div>
        </div>

        {/* 2-Column Grid: Profile / Jump Back In on Left & Donut Progress on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Left Column: Developer Profile Card */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
              {/* Profile Header */}
              <div className="flex items-center gap-4 mb-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-400 text-xl font-bold text-slate-950 shadow-lg shadow-sky-500/20">
                  {username.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white truncate">{username}</h2>
                  </div>
                  <p className="text-xs leading-normal text-slate-400 truncate">{email}</p>
                  <span
                    className={`inline-flex items-center gap-1.5 mt-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                      role === 'ADMIN'
                        ? 'border-violet-500/40 bg-violet-500/15 text-violet-300'
                        : 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${role === 'ADMIN' ? 'bg-violet-400' : 'bg-cyan-400'}`} />
                    {role === 'ADMIN' ? 'Admin' : 'Placement Prep'}
                  </span>
                </div>
              </div>

              {/* 2x2 KPI Stat Tiles */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-800/80 pt-4">
                <div className="rounded-xl border border-orange-500/20 bg-orange-500/[0.06] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Streak</p>
                  <p className="mt-1 text-lg font-bold text-orange-300 leading-tight">🔥 {streak}d</p>
                </div>

                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Solved</p>
                  <p className="mt-1 text-lg font-bold text-emerald-300 leading-tight">
                    {solvedCount}
                    {totalPool > 0 && <span className="text-xs font-medium text-slate-400"> / {totalPool}</span>}
                  </p>
                </div>

                <Link
                  to="/leaderboard"
                  className="rounded-xl border border-sky-500/20 bg-sky-500/[0.06] p-3 transition-all hover:border-sky-400/50 hover:bg-sky-500/10"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Monthly Rank</p>
                  <p className="mt-1 text-lg font-bold text-sky-300 leading-tight">
                    {myStanding?.rank > 0 ? `#${myStanding.rank}` : '—'}
                    {myStanding?.points > 0 && (
                      <span className="ml-1 text-[11px] font-medium text-slate-300">({myStanding.points} pts)</span>
                    )}
                  </p>
                </Link>

                <div className="rounded-xl border border-cyan-500/20 bg-cyan-500/[0.06] p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Acceptance</p>
                  <p className="mt-1 text-lg font-bold text-cyan-300 leading-tight">
                    {acceptanceRate}%
                    <span className="ml-1 text-[11px] font-medium text-slate-400">({totalSubmissions} subs)</span>
                  </p>
                </div>
              </div>

              {/* Languages Section */}
              <div className="mt-4 border-t border-slate-800/80 pt-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {topLanguages.length > 0 ? 'Top Languages' : 'Supported Languages'}
                  </span>
                  <span className="text-[10px] font-medium text-emerald-400/90">
                    {topLanguages.length > 0 ? `${totalSubmissions} runs` : 'Live Sandbox'}
                  </span>
                </div>

                {topLanguages.length > 0 ? (
                  <div className="space-y-2.5">
                    {topLanguages.map(([lang, count]) => {
                      const meta = LANGUAGE_META[lang] || {
                        label: lang.toUpperCase(),
                        dot: 'bg-slate-400',
                        bar: 'bg-cyan-400',
                      };
                      const share = totalSubmissions > 0 ? Math.round((count / totalSubmissions) * 100) : 0;
                      return (
                        <div key={lang}>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="inline-flex items-center gap-2 font-semibold text-slate-200">
                              <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                              {meta.label}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              <span className="font-semibold text-slate-200">{count}</span> ({share}%)
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                            <div className={`h-full rounded-full ${meta.bar} transition-all`} style={{ width: `${share}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div>
                    <div className="flex flex-wrap gap-2">
                      {AVAILABLE_LANGUAGES.map((lang) => {
                        const meta = LANGUAGE_META[lang];
                        return (
                          <Link
                            key={lang}
                            to="/editor"
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all hover:brightness-125 ${meta.pill}`}
                          >
                            <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </Link>
                        );
                      })}
                    </div>
                    <p className="mt-2.5 text-[11px] text-slate-400">
                      Submit a solution to track your language breakdown.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Jump Back In Card */}
            {continueProblem && (
              <div className="rounded-2xl border border-sky-500/30 bg-sky-500/[0.05] p-5 backdrop-blur-xl shadow-lg shadow-sky-500/5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                    {continueProblem.lastAttempt ? 'Continue Solving' : 'Recommended Problem'}
                  </span>
                  <span className="text-xs font-semibold text-emerald-300">
                    {continueProblem.problem.difficulty}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mb-1">
                  {continueProblem.problem.id}. {continueProblem.problem.title}
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 mb-4">
                  {continueProblem.problem.description}
                </p>
                <Link
                  to={`/editor?problemId=${continueProblem.problem.id}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 py-2.5 px-4 text-xs font-bold text-slate-950 shadow-md shadow-cyan-500/20 hover:brightness-110 transition-all"
                >
                  <span>Resume in Code Editor</span>
                  <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                  </svg>
                </Link>
              </div>
            )}
          </div>

          {/* Right Column: Progress Card with Circular Donut Chart */}
          <div className="lg:col-span-2 space-y-6">
            {userProgress && (
              <DsaProgressCard
                userProgress={userProgress}
                problems={problems}
                attemptingCount={attemptingCount}
              />
            )}

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-xl">
                <span className="text-xs text-slate-400">Submissions</span>
                <div className="mt-1 text-2xl font-bold text-white">{totalSubmissions}</div>
                <span className="text-[10px] text-cyan-400">Lifetime runs</span>
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-xl">
                <span className="text-xs text-slate-400">Accepted Solutions</span>
                <div className="mt-1 text-2xl font-bold text-emerald-400">{acceptedCount}</div>
                <span className="text-[10px] text-emerald-400/90">{acceptanceRate}% accuracy</span>
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-xl">
                <span className="text-xs text-slate-400">Problems Available</span>
                <div className="mt-1 text-2xl font-bold text-sky-400">{problems.length}</div>
                <span className="text-[10px] text-slate-400">In problem library</span>
              </div>
            </div>

            {/* Recent Submissions right below Quick Metrics */}
            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-xl shadow-2xl shadow-black/30">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-base font-bold text-white">Recent Submissions</h2>
                  <p className="text-xs text-slate-400">Latest problem runs and grading results</p>
                </div>
                <Link
                  to="/problems"
                  className="shrink-0 text-xs font-semibold text-cyan-400 hover:text-cyan-300 transition-colors"
                >
                  Browse all →
                </Link>
              </div>

              {loading ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading submissions...</div>
              ) : history.length === 0 ? (
                <div className="py-6 text-center">
                  <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/80 text-slate-400 mb-2">
                    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="16 18 22 12 16 6" />
                      <polyline points="8 6 2 12 8 18" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-white">No submissions yet</p>
                  <p className="text-xs text-slate-400 mt-1">Pick a problem and submit code to see results here.</p>
                  <Link
                    to="/problems"
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-cyan-400 hover:underline"
                  >
                    Go to DSA Library →
                  </Link>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-800/60">
                    <thead>
                      <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="pb-2.5 pr-3">Problem</th>
                        <th className="pb-2.5 px-2.5">Status</th>
                        <th className="pb-2.5 px-2.5">Lang</th>
                        <th className="pb-2.5 px-2.5 hidden sm:table-cell">Runtime</th>
                        <th className="pb-2.5 px-2.5 hidden md:table-cell">Time</th>
                        <th className="pb-2.5 pl-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/40 text-xs">
                      {history.slice(0, 5).map((item) => {
                        const prob = item.problemId ? problemsMap.get(item.problemId) : null;
                        const problemTitle = prob ? `${prob.id}. ${prob.title}` : `Problem #${item.problemId || 'General'}`;
                        return (
                          <tr key={item.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="py-2.5 pr-3 max-w-[180px] truncate">
                              {item.problemId ? (
                                <Link
                                  to={`/problems/${item.problemId}`}
                                  className="font-medium text-slate-200 hover:text-cyan-300 transition-colors"
                                  title={problemTitle}
                                >
                                  {problemTitle}
                                </Link>
                              ) : (
                                <span className="text-slate-400">Freeform Code Run</span>
                              )}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              {getStatusBadge(item.status)}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap font-mono text-slate-300 capitalize">
                              {item.language || 'Java'}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap font-mono text-slate-400 hidden sm:table-cell">
                              {item.executionTime != null ? `${item.executionTime} ms` : '—'}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap text-slate-400 hidden md:table-cell">
                              {formatDate(item.createdAt)}
                            </td>
                            <td className="py-2.5 pl-2.5 whitespace-nowrap text-right">
                              <Link
                                to={item.problemId ? `/editor?problemId=${item.problemId}` : '/editor'}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-cyan-300 hover:border-cyan-400 hover:bg-slate-700 transition-all"
                              >
                                <span>Open</span>
                                <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                                </svg>
                              </Link>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Coming Soon Preview */}
        <section className="rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/50 p-5 backdrop-blur-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-white">Coming Soon Inside CodeArena</h2>
              <p className="text-xs text-slate-400">New practice modules launching inside this same workspace</p>
            </div>
            <span className="self-start sm:self-auto rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-cyan-300">
              In Progress
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">SQL Practice Arena</h3>
                <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-300">
                  Coming Soon
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Write and test real SQL queries — joins, subqueries, and window functions — against sample tables.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">AI Mock Interview</h3>
                <span className="rounded-full border border-violet-500/30 bg-violet-500/10 px-2 py-0.5 text-[10px] font-semibold text-violet-300">
                  Coming Soon
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-400 leading-relaxed">
                Practice technical and HR rounds with adaptive follow-up questions and structured feedback.
              </p>
            </div>
          </div>
        </section>

        {/* Feedback Strip */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-slate-800/80 bg-slate-900/60 px-5 py-4 backdrop-blur-xl">
          <div>
            <p className="text-sm font-semibold text-white">Found a bug or have a suggestion?</p>
            <p className="text-xs text-slate-400">
              Share bugs, feature ideas, or quick reviews directly with the CodeArena builder.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackOpen(true)}
            className="self-start sm:self-auto shrink-0 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 hover:text-white transition-all"
          >
            Send Feedback
          </button>
        </section>
      </main>
      <FeedbackModal isOpen={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </div>
  );
}
