import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const STATUS_BADGE = {
  ACCEPTED: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  WRONG_ANSWER: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  TIME_LIMIT_EXCEEDED: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  TIMEOUT: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  COMPILE_ERROR: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  COMPILATION_ERROR: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  RUNTIME_ERROR: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  PENDING: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  RUNNING: 'border-sky-500/40 bg-sky-500/15 text-sky-300',
  ERROR: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  SUCCESS: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString();
};

const AdminPage = () => {
  const [tab, setTab] = useState('OVERVIEW'); // 'OVERVIEW' | 'USERS' | 'SUBMISSIONS' | 'HEALTH' | 'FEEDBACK'
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [problemHealth, setProblemHealth] = useState([]);
  const [feedbackItems, setFeedbackItems] = useState([]);
  const [feedbackTypeFilter, setFeedbackTypeFilter] = useState('ALL');
  const [userSearch, setUserSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [langFilter, setLangFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionMsg, setActionMsg] = useState('');

  const loadData = async (currentTab = tab) => {
    try {
      setLoading(true);
      setError('');
      if (currentTab === 'OVERVIEW') {
        setOverview(await api.getAdminOverview());
      } else if (currentTab === 'USERS') {
        setUsers(await api.getAdminUsers(userSearch));
      } else if (currentTab === 'SUBMISSIONS') {
        setSubmissions(await api.getAdminSubmissions({ status: statusFilter, language: langFilter, limit: 100 }));
      } else if (currentTab === 'HEALTH') {
        setProblemHealth(await api.getAdminProblemHealth());
      } else if (currentTab === 'FEEDBACK') {
        setFeedbackItems(await api.getAdminFeedback(feedbackTypeFilter));
      }
    } catch (err) {
      const code = err?.response?.status;
      setError(
        code === 403
          ? 'Access denied — admin privileges required.'
          : 'Could not load admin metrics right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!userToDelete) return;
    setDeleting(true);
    setError('');
    setActionMsg('');
    try {
      await api.deleteAdminUser(userToDelete.id);
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
      setActionMsg(`Deleted user "${userToDelete.username}" and their related records.`);
      setUserToDelete(null);
    } catch (err) {
      setError(err?.response?.data?.message || err?.response?.data || 'Could not delete user.');
      setUserToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleFeedbackStatus = async (item) => {
    const nextStatus = item.status === 'REVIEWED' ? 'NEW' : 'REVIEWED';
    setError('');
    setActionMsg('');
    try {
      const updated = await api.updateAdminFeedbackStatus(item.id, nextStatus);
      setFeedbackItems((prev) => prev.map((f) => (f.id === item.id ? updated : f)));
      setActionMsg(`Marked feedback #${item.id} as ${updated.status}.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not update feedback status.');
    }
  };

  const handleDeleteFeedback = async (id) => {
    setError('');
    setActionMsg('');
    try {
      await api.deleteAdminFeedback(id);
      setFeedbackItems((prev) => prev.filter((f) => f.id !== id));
      setActionMsg(`Deleted feedback #${id}.`);
    } catch (err) {
      setError(err?.response?.data?.message || 'Could not delete feedback.');
    }
  };

  useEffect(() => {
    loadData(tab);
  }, [tab, statusFilter, langFilter, feedbackTypeFilter]);

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Admin Control</h1>
              <span className="rounded-full border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-violet-300">
                Owner Only
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Monitor users, submissions, worker health, and problem difficulty signals in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadData(tab)}
            className="self-start sm:self-auto rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-cyan-500/50 hover:text-white transition-all"
          >
            Refresh Data
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-2 rounded-2xl border border-slate-800/80 bg-slate-900/70 p-2 backdrop-blur-xl">
          {[
            { key: 'OVERVIEW', label: 'Overview' },
            { key: 'USERS', label: 'Users' },
            { key: 'SUBMISSIONS', label: 'Submissions' },
            { key: 'HEALTH', label: 'Problem Health' },
            { key: 'FEEDBACK', label: 'Feedback' },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all ${
                tab === item.key
                  ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {actionMsg && (
          <div className="mb-6 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            {actionMsg}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-300">Loading admin data...</p>
          </div>
        ) : tab === 'OVERVIEW' && overview ? (
          <div className="space-y-6">
            {/* Primary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Users</p>
                <p className="mt-1 text-3xl font-bold text-white">{overview.totalUsers}</p>
                <p className="mt-1 text-xs text-emerald-300">+{overview.newUsers7d} in last 7d</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Active Users</p>
                <p className="mt-1 text-3xl font-bold text-cyan-300">{overview.activeUsers24h}</p>
                <p className="mt-1 text-xs text-slate-400">24h · {overview.activeUsers7d} in 7d</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Submissions</p>
                <p className="mt-1 text-3xl font-bold text-white">{overview.totalSubmissions}</p>
                <p className="mt-1 text-xs text-sky-300">{overview.submissionsToday} today · {overview.acceptanceRate}% AC</p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Worker Alerts</p>
                <p className={`mt-1 text-3xl font-bold ${overview.pendingOrRunningCount > 5 || overview.errorOrTleCount > 0 ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {overview.pendingOrRunningCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">Pending/Running · {overview.errorOrTleCount} Err/RE/TLE</p>
              </div>
            </div>

            {/* Catalog + Breakdowns */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <h2 className="text-sm font-bold text-white mb-3">Platform Pool</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-400">DSA Problems</span><span className="font-bold text-white">{overview.totalProblems}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Companies</span><span className="font-bold text-white">{overview.totalCompanies}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Pattern Groups</span><span className="font-bold text-white">{overview.totalPatterns}</span></div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <h2 className="text-sm font-bold text-white mb-3">Languages Used</h2>
                {Object.keys(overview.languageBreakdown || {}).length === 0 ? (
                  <p className="text-xs text-slate-400">No submissions yet.</p>
                ) : (
                  <div className="space-y-2 text-sm">
                    {Object.entries(overview.languageBreakdown).map(([lang, count]) => (
                      <div key={lang} className="flex justify-between">
                        <span className="capitalize text-slate-300">{lang}</span>
                        <span className="font-bold text-cyan-300">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <h2 className="text-sm font-bold text-white mb-3">Verdict Breakdown</h2>
                {Object.keys(overview.statusBreakdown || {}).length === 0 ? (
                  <p className="text-xs text-slate-400">No submissions yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.statusBreakdown).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <span className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_BADGE[status] || 'border-slate-700 text-slate-300'}`}>
                          {status}
                        </span>
                        <span className="font-bold text-slate-100">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : tab === 'USERS' ? (
          <div className="space-y-4">
            <form
              onSubmit={(e) => { e.preventDefault(); loadData('USERS'); }}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                placeholder="Search by username or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="flex-1 rounded-xl border border-slate-800 bg-slate-950/80 px-4 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
              >
                Search
              </button>
            </form>
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800">
                  <thead className="bg-slate-950/80 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <tr>
                      <th className="px-4 py-3 text-left">User</th>
                      <th className="px-4 py-3 text-left">Email</th>
                      <th className="px-4 py-3 text-left">Role</th>
                      <th className="px-4 py-3 text-right">Solved</th>
                      <th className="px-4 py-3 text-right">Subs</th>
                      <th className="px-4 py-3 text-right">Acc %</th>
                      <th className="px-4 py-3 text-right">Streak</th>
                      <th className="px-4 py-3 text-left">Joined</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-sm">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-semibold text-white">{u.username}</td>
                        <td className="px-4 py-3 text-xs text-slate-300">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${u.role === 'ADMIN' ? 'border-violet-500/40 bg-violet-500/15 text-violet-300' : 'border-slate-700 bg-slate-800/60 text-slate-300'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-cyan-300">{u.solvedCount}</td>
                        <td className="px-4 py-3 text-right text-slate-200">{u.totalSubmissions}</td>
                        <td className="px-4 py-3 text-right text-slate-300">{u.accuracyPercent}%</td>
                        <td className="px-4 py-3 text-right text-emerald-300">{u.streakCount}d</td>
                        <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{formatDateTime(u.createdAt)}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {u.role === 'ADMIN' ? (
                            <span className="text-[11px] text-slate-500">Protected</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setUserToDelete(u)}
                              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 transition-colors"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {users.length === 0 && <p className="p-8 text-center text-sm text-slate-400">No users found.</p>}
            </div>
          </div>
        ) : tab === 'SUBMISSIONS' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="">All Statuses</option>
                {['ACCEPTED', 'WRONG_ANSWER', 'COMPILE_ERROR', 'RUNTIME_ERROR', 'TIME_LIMIT_EXCEEDED', 'PENDING', 'RUNNING', 'ERROR'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={langFilter}
                onChange={(e) => setLangFilter(e.target.value)}
                className="rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
              >
                <option value="">All Languages</option>
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
              </select>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800">
                  <thead className="bg-slate-950/80 text-xs font-semibold uppercase tracking-wider text-slate-300">
                    <tr>
                      <th className="px-4 py-3 text-left">ID</th>
                      <th className="px-4 py-3 text-left">Student</th>
                      <th className="px-4 py-3 text-left">Problem</th>
                      <th className="px-4 py-3 text-left">Lang</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-right">Tests</th>
                      <th className="px-4 py-3 text-right">Time</th>
                      <th className="px-4 py-3 text-left">When</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {submissions.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-800/40">
                        <td className="px-4 py-3 font-mono text-slate-400">#{s.id}</td>
                        <td className="px-4 py-3 font-semibold text-white">{s.username}</td>
                        <td className="px-4 py-3 text-slate-200">
                          {s.problemId ? (
                            <Link to={`/problems/${s.problemId}`} className="hover:text-cyan-300">{s.problemTitle}</Link>
                          ) : s.problemTitle}
                        </td>
                        <td className="px-4 py-3 uppercase text-slate-300">{s.language}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_BADGE[s.status] || 'border-slate-700 text-slate-300'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">
                          {s.passedCount != null && s.totalCount != null ? `${s.passedCount}/${s.totalCount}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-300">{s.executionTime ? `${s.executionTime} ms` : '—'}</td>
                        <td className="px-4 py-3 text-slate-400 whitespace-nowrap">{formatDateTime(s.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {submissions.length === 0 && <p className="p-8 text-center text-sm text-slate-400">No submissions match your filters.</p>}
            </div>
          </div>
        ) : tab === 'HEALTH' ? (
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-800">
                <thead className="bg-slate-950/80 text-xs font-semibold uppercase tracking-wider text-slate-300">
                  <tr>
                    <th className="px-4 py-3 text-left">Problem</th>
                    <th className="px-4 py-3 text-left">Difficulty</th>
                    <th className="px-4 py-3 text-right">Attempts</th>
                    <th className="px-4 py-3 text-right">Solvers</th>
                    <th className="px-4 py-3 text-right">Solve Rate</th>
                    <th className="px-4 py-3 text-right">Avg Time</th>
                    <th className="px-4 py-3 text-left">Top Failure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs">
                  {problemHealth.map((row) => (
                    <tr key={row.problemId} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 text-sm font-semibold text-white">
                        <Link to={`/problems/${row.problemId}`} className="hover:text-cyan-300">{row.title}</Link>
                      </td>
                      <td className="px-4 py-3">{row.difficulty}</td>
                      <td className="px-4 py-3 text-right text-slate-200 font-semibold">{row.attempts}</td>
                      <td className="px-4 py-3 text-right text-cyan-300">{row.uniqueSolvers}</td>
                      <td className="px-4 py-3 text-right text-slate-200">{row.solveRatePercent}%</td>
                      <td className="px-4 py-3 text-right text-slate-300">{row.avgExecutionTimeMs ? `${row.avgExecutionTimeMs} ms` : '—'}</td>
                      <td className="px-4 py-3 text-slate-300">{row.topFailureStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'FEEDBACK' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {['ALL', 'BUG', 'SUGGESTION', 'REVIEW'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setFeedbackTypeFilter(t)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all ${
                      feedbackTypeFilter === t
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                  >
                    {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-400">{feedbackItems.length} entries</span>
            </div>

            {feedbackItems.length === 0 ? (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-10 text-center text-sm text-slate-400">
                No feedback entries yet for this filter.
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackItems.map((item) => {
                  const typeBadge =
                    item.type === 'BUG'
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : item.type === 'SUGGESTION'
                      ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                      : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300';
                  const statusBadge =
                    item.status === 'REVIEWED'
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300';
                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-5 backdrop-blur-xl"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${typeBadge}`}>
                            {item.type}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadge}`}>
                            {item.status}
                          </span>
                          <span className="font-semibold text-white">{item.username}</span>
                          {item.pagePath && (
                            <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                              {item.pagePath}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400">{formatDateTime(item.createdAt)}</span>
                      </div>

                      <p className="text-sm text-slate-200 whitespace-pre-wrap leading-relaxed mb-4">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeedbackStatus(item)}
                          className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20 transition-colors"
                        >
                          {item.status === 'REVIEWED' ? 'Mark as New' : 'Mark Reviewed'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(item.id)}
                          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}
      </main>

      {userToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !deleting && setUserToDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-white mb-2">Delete User Account?</h2>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Permanently remove <span className="font-bold text-white">{userToDelete.username}</span>{' '}
              (<span className="text-slate-400">{userToDelete.email}</span>)? This will also delete their submissions, leaderboard points, mock test attempts, and OTP tokens. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setUserToDelete(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 disabled:opacity-60"
              >
                {deleting ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPage;
