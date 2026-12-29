import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const STATUS_BADGE = {
  ACCEPTED: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  WRONG_ANSWER: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  TIME_LIMIT_EXCEEDED: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  TIMEOUT: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  COMPILE_ERROR: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]',
  COMPILATION_ERROR: 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]',
  RUNTIME_ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  PENDING: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  RUNNING: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  SUCCESS: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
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
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">Admin Control</h1>
              <span className="rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#6D28D9]">
                Owner Only
              </span>
            </div>
            <p className="mt-1 text-sm text-[#4B5563]">
              Monitor users, submissions, worker health, and problem difficulty signals in real time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadData(tab)}
            className="self-start sm:self-auto rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F3F6] transition-colors"
          >
            Refresh Data
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-[#E4E7EC] bg-white p-1.5 shadow-sm">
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
              className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                tab === item.key
                  ? 'bg-[#0F766E] text-white'
                  : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {actionMsg && (
          <div className="mb-6 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
            {actionMsg}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center shadow-sm">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs text-[#6B7280]">Loading admin data...</p>
          </div>
        ) : tab === 'OVERVIEW' && overview ? (
          <div className="space-y-6">
            {/* Primary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 tabular-nums">
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Total Users</p>
                <p className="mt-1 text-3xl font-bold text-[#111827]">{overview.totalUsers}</p>
                <p className="mt-1 text-xs font-medium text-[#047857]">+{overview.newUsers7d} in last 7d</p>
              </div>
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Active Users</p>
                <p className="mt-1 text-3xl font-bold text-[#0F766E]">{overview.activeUsers24h}</p>
                <p className="mt-1 text-xs text-[#6B7280]">24h · {overview.activeUsers7d} in 7d</p>
              </div>
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Submissions</p>
                <p className="mt-1 text-3xl font-bold text-[#111827]">{overview.totalSubmissions}</p>
                <p className="mt-1 text-xs font-medium text-[#1D4ED8]">{overview.submissionsToday} today · {overview.acceptanceRate}% AC</p>
              </div>
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Worker Alerts</p>
                <p className={`mt-1 text-3xl font-bold ${overview.pendingOrRunningCount > 5 || overview.errorOrTleCount > 0 ? 'text-[#B45309]' : 'text-[#047857]'}`}>
                  {overview.pendingOrRunningCount}
                </p>
                <p className="mt-1 text-xs text-[#6B7280]">Pending/Running · {overview.errorOrTleCount} Err/RE/TLE</p>
              </div>
            </div>

            {/* Catalog + Breakdowns */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 tabular-nums">
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#111827] mb-3">Platform Pool</h2>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-[#4B5563]">DSA Problems</span><span className="font-bold text-[#111827]">{overview.totalProblems}</span></div>
                  <div className="flex justify-between"><span className="text-[#4B5563]">Companies</span><span className="font-bold text-[#111827]">{overview.totalCompanies}</span></div>
                  <div className="flex justify-between"><span className="text-[#4B5563]">Pattern Groups</span><span className="font-bold text-[#111827]">{overview.totalPatterns}</span></div>
                </div>
              </div>

              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#111827] mb-3">Languages Used</h2>
                {Object.keys(overview.languageBreakdown || {}).length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No submissions yet.</p>
                ) : (
                  <div className="space-y-2 text-sm">
                    {Object.entries(overview.languageBreakdown).map(([lang, count]) => (
                      <div key={lang} className="flex justify-between">
                        <span className="capitalize text-[#374151]">{lang}</span>
                        <span className="font-bold text-[#0F766E]">{count}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm">
                <h2 className="text-sm font-bold text-[#111827] mb-3">Verdict Breakdown</h2>
                {Object.keys(overview.statusBreakdown || {}).length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No submissions yet.</p>
                ) : (
                  <div className="space-y-2 text-xs">
                    {Object.entries(overview.statusBreakdown).map(([status, count]) => (
                      <div key={status} className="flex items-center justify-between">
                        <span className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_BADGE[status] || 'border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]'}`}>
                          {status}
                        </span>
                        <span className="font-bold text-[#111827]">{count}</span>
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
                aria-label="Search users by username or email"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="flex-1 rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-sm text-[#111827] placeholder-[#9CA3AF] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
              >
                Search
              </button>
            </form>
            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E4E7EC] tabular-nums">
                  <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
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
                  <tbody className="divide-y divide-[#E4E7EC] text-sm">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-semibold text-[#111827]">{u.username}</td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${u.role === 'ADMIN' ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9]' : 'border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0F766E]">{u.solvedCount}</td>
                        <td className="px-4 py-3 text-right text-[#111827]">{u.totalSubmissions}</td>
                        <td className="px-4 py-3 text-right text-[#4B5563]">{u.accuracyPercent}%</td>
                        <td className="px-4 py-3 text-right text-[#047857]">{u.streakCount}d</td>
                        <td className="px-4 py-3 text-xs text-[#6B7280] whitespace-nowrap">{formatDateTime(u.createdAt)}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {u.role === 'ADMIN' ? (
                            <span className="text-[11px] text-[#9CA3AF]">Protected</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setUserToDelete(u)}
                              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors"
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
              {users.length === 0 && <p className="p-8 text-center text-sm text-[#6B7280]">No users found.</p>}
            </div>
          </div>
        ) : tab === 'SUBMISSIONS' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-3">
              <select
                value={statusFilter}
                aria-label="Filter submissions by status"
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-xs text-[#111827] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="">All Statuses</option>
                {['ACCEPTED', 'WRONG_ANSWER', 'COMPILE_ERROR', 'RUNTIME_ERROR', 'TIME_LIMIT_EXCEEDED', 'PENDING', 'RUNNING', 'ERROR'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                value={langFilter}
                aria-label="Filter submissions by language"
                onChange={(e) => setLangFilter(e.target.value)}
                className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-xs text-[#111827] focus:border-[#0F766E] focus:outline-none"
              >
                <option value="">All Languages</option>
                <option value="java">Java</option>
                <option value="python">Python</option>
                <option value="cpp">C++</option>
              </select>
            </div>
            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E4E7EC] tabular-nums">
                  <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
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
                  <tbody className="divide-y divide-[#E4E7EC] text-xs">
                    {submissions.map((s) => (
                      <tr key={s.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-4 py-3 font-mono text-[#6B7280]">#{s.id}</td>
                        <td className="px-4 py-3 font-semibold text-[#111827]">{s.username}</td>
                        <td className="px-4 py-3 text-[#374151]">
                          {s.problemId ? (
                            <Link to={`/problems/${s.problemId}`} className="hover:text-[#0F766E]">{s.problemTitle}</Link>
                          ) : s.problemTitle}
                        </td>
                        <td className="px-4 py-3 uppercase text-[#4B5563]">{s.language}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full border px-2 py-0.5 font-semibold ${STATUS_BADGE[s.status] || 'border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]'}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-[#4B5563]">
                          {s.passedCount != null && s.totalCount != null ? `${s.passedCount}/${s.totalCount}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-right text-[#4B5563]">{s.executionTime ? `${s.executionTime} ms` : '—'}</td>
                        <td className="px-4 py-3 text-[#6B7280] whitespace-nowrap">{formatDateTime(s.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {submissions.length === 0 && <p className="p-8 text-center text-sm text-[#6B7280]">No submissions match your filters.</p>}
            </div>
          </div>
        ) : tab === 'HEALTH' ? (
          <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E4E7EC] tabular-nums">
                <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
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
                <tbody className="divide-y divide-[#E4E7EC] text-xs">
                  {problemHealth.map((row) => (
                    <tr key={row.problemId} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 text-sm font-semibold text-[#111827]">
                        <Link to={`/problems/${row.problemId}`} className="hover:text-[#0F766E]">{row.title}</Link>
                      </td>
                      <td className="px-4 py-3 text-[#4B5563]">{row.difficulty}</td>
                      <td className="px-4 py-3 text-right text-[#111827] font-semibold">{row.attempts}</td>
                      <td className="px-4 py-3 text-right text-[#0F766E] font-medium">{row.uniqueSolvers}</td>
                      <td className="px-4 py-3 text-right text-[#111827]">{row.solveRatePercent}%</td>
                      <td className="px-4 py-3 text-right text-[#4B5563]">{row.avgExecutionTimeMs ? `${row.avgExecutionTimeMs} ms` : '—'}</td>
                      <td className="px-4 py-3 text-[#4B5563]">{row.topFailureStatus}</td>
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
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      feedbackTypeFilter === t
                        ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-[#E4E7EC] bg-white text-[#4B5563] hover:border-[#CBD2DC] hover:text-[#111827]'
                    }`}
                  >
                    {t === 'ALL' ? 'All' : t.charAt(0) + t.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <span className="text-xs tabular-nums text-[#6B7280]">{feedbackItems.length} entries</span>
            </div>

            {feedbackItems.length === 0 ? (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-10 text-center text-sm text-[#6B7280] shadow-sm">
                No feedback entries yet for this filter.
              </div>
            ) : (
              <div className="space-y-3">
                {feedbackItems.map((item) => {
                  const typeBadge =
                    item.type === 'BUG'
                      ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                      : item.type === 'SUGGESTION'
                      ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]';
                  const statusBadge =
                    item.status === 'REVIEWED'
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                      : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]';
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#E4E7EC] bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${typeBadge}`}>
                            {item.type}
                          </span>
                          <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadge}`}>
                            {item.status}
                          </span>
                          <span className="font-semibold text-[#111827]">{item.username}</span>
                          {item.pagePath && (
                            <span className="rounded bg-[#F1F3F6] border border-[#E4E7EC] px-2 py-0.5 font-mono text-[11px] text-[#4B5563]">
                              {item.pagePath}
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#6B7280]">{formatDateTime(item.createdAt)}</span>
                      </div>

                      <p className="text-sm text-[#374151] whitespace-pre-wrap leading-relaxed mb-4">
                        {item.message}
                      </p>

                      <div className="flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleFeedbackStatus(item)}
                          className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1.5 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60 transition-colors"
                        >
                          {item.status === 'REVIEWED' ? 'Mark as New' : 'Mark Reviewed'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFeedback(item.id)}
                          className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-1.5 text-xs font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !deleting && setUserToDelete(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#111827] mb-2">Delete User Account?</h2>
            <p className="text-xs text-[#4B5563] leading-relaxed mb-4">
              Permanently remove <span className="font-bold text-[#111827]">{userToDelete.username}</span>{' '}
              (<span className="text-[#6B7280]">{userToDelete.email}</span>)? This will also delete their submissions, leaderboard points, mock test attempts, and OTP tokens. This cannot be undone.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setUserToDelete(null)}
                className="rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F3F6]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] disabled:opacity-60"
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
