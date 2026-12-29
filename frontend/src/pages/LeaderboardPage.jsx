import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const PODIUM_STYLES = {
  1: {
    card: 'border-amber-300 bg-amber-50/60',
    badge: 'bg-amber-500 text-white',
    label: '#1 Leader',
  },
  2: {
    card: 'border-[#CBD2DC] bg-white',
    badge: 'bg-gray-600 text-white',
    label: '#2 Runner-up',
  },
  3: {
    card: 'border-orange-200 bg-orange-50/50',
    badge: 'bg-orange-600 text-white',
    label: '#3',
  },
};

const LeaderboardPage = () => {
  const [period, setPeriod] = useState('monthly'); // 'monthly' | 'all'
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const isAuth = api.isAuthenticated();

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const res = await api.getLeaderboard(period);
        setData(res);
      } catch (err) {
        console.error('Error loading leaderboard:', err);
        setError('Could not load leaderboard right now.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period]);

  const entries = data?.entries || [];
  const myEntry = data?.myEntry;
  const topThree = entries.length >= 3 ? entries.slice(0, 3) : [];

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Leaderboard
              </h1>
              {data?.periodLabel && (
                <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#0F766E]">
                  {data.periodLabel} · {data.totalRankedUsers} ranked
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-[#4B5563]">
              Compete on consistency and problem difficulty — every unique accepted problem counts once.
            </p>
          </div>

          {/* Period Toggle */}
          <div className="self-start md:self-auto flex rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-1">
            {[
              { key: 'monthly', label: 'This Month' },
              { key: 'all', label: 'All Time' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPeriod(tab.key)}
                className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
                  period === tab.key
                    ? 'bg-white text-[#0F766E] shadow-sm'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Points Rules Bar */}
        <section className="rounded-xl border border-[#E4E7EC] bg-white px-5 py-3.5 mb-5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm">
          <div className="flex flex-wrap items-center gap-2 font-semibold">
            <span className="text-[#6B7280] uppercase tracking-wider text-[10px]">Scoring</span>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700">Easy +10</span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-amber-700">Medium +25</span>
            <span className="rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-red-700">Hard +50</span>
            <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[#0F766E]">1st-Attempt Bonus +5</span>
          </div>
          <span className="text-[11px] text-[#6B7280]">
            Tie-break: Hard solved → Medium solved → Earliest completion
          </span>
        </section>

        {/* My Standing Card */}
        {isAuth && myEntry && (
          <section className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-5 mb-6">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">Your Rank</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-[#111827]">
                  {myEntry.rank > 0 ? `#${myEntry.rank}` : 'Unranked'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">Points</p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F766E]">{myEntry.points}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">Solved</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-[#111827]">{myEntry.solvedCount}</p>
                <p className="text-[11px] tabular-nums text-[#4B5563]">
                  <span className="text-emerald-700 font-medium">E {myEntry.easySolved}</span> ·{' '}
                  <span className="text-amber-700 font-medium">M {myEntry.mediumSolved}</span> ·{' '}
                  <span className="text-red-700 font-medium">H {myEntry.hardSolved}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">1st-Try Bonus</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-amber-700">{myEntry.firstAttemptCount}</p>
                <p className="text-[11px] tabular-nums text-[#4B5563]">+{myEntry.firstAttemptCount * 5} pts</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#0F766E]">Streak</p>
                <p className="mt-1 text-xl font-bold tabular-nums text-emerald-700">{myEntry.streakCount}d</p>
              </div>
            </div>
          </section>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs text-[#4B5563]">Loading leaderboard...</p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <p className="text-base font-bold text-[#111827]">No ranked solves yet for {data?.periodLabel}.</p>
            <p className="mt-1 text-sm text-[#4B5563]">
              Be the first on the board — solve any problem from the placement pool to earn points.
            </p>
            <Link
              to="/patterns"
              className="mt-4 inline-flex items-center rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
            >
              Start Solving →
            </Link>
          </div>
        ) : (
          <>
            {/* Top 3 Podium */}
            {topThree.length === 3 && (
              <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                {topThree.map((entry) => {
                  const style = PODIUM_STYLES[entry.rank];
                  return (
                    <div
                      key={entry.userId}
                      className={`rounded-xl border p-5 shadow-sm ${style.card}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}>
                          {style.label}
                        </span>
                        <span className="text-lg font-bold tabular-nums text-[#111827]">{entry.points} pts</span>
                      </div>
                      <div className="mt-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E4E7EC] bg-white text-sm font-bold text-[#0F766E]">
                          {entry.username.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#111827]">
                            {entry.username} {entry.me && <span className="text-xs text-[#0F766E]">(You)</span>}
                          </p>
                          <p className="text-[11px] tabular-nums text-[#6B7280]">
                            {entry.solvedCount} solved · {entry.streakCount}d streak
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold tabular-nums">
                        <span className="text-emerald-700">E {entry.easySolved}</span>
                        <span className="text-amber-700">M {entry.mediumSolved}</span>
                        <span className="text-red-700">H {entry.hardSolved}</span>
                        <span className="text-[#0F766E] ml-auto">★ {entry.firstAttemptCount} 1st-try</span>
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Full Ranking Table */}
            <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-[#E4E7EC]">
                  <thead className="bg-[#F1F3F6]">
                    <tr>
                      <th className="w-20 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Rank</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Student</th>
                      <th className="w-28 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Points</th>
                      <th className="w-24 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Solved</th>
                      <th className="w-36 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#4B5563]">E / M / H</th>
                      <th className="w-28 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#4B5563]">1st-Try</th>
                      <th className="w-24 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#4B5563]">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E7EC]">
                    {entries.map((entry) => (
                      <tr
                        key={entry.userId}
                        className={`transition-colors ${
                          entry.me ? 'bg-[#F0FDFA]' : 'hover:bg-[#F6F7F9]'
                        }`}
                      >
                        <td className="px-5 py-3 whitespace-nowrap">
                          <span className={`inline-flex h-6 min-w-[2rem] items-center justify-center rounded-md px-2 text-xs font-bold font-mono tabular-nums ${
                            entry.rank === 1
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : entry.rank === 2
                              ? 'bg-gray-100 text-gray-700 border border-gray-300'
                              : entry.rank === 3
                              ? 'bg-orange-50 text-orange-700 border border-orange-200'
                              : 'text-[#6B7280]'
                          }`}>
                            #{entry.rank}
                          </span>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#E4E7EC] bg-[#F1F3F6] text-xs font-bold text-[#0F766E]">
                              {entry.username.charAt(0).toUpperCase()}
                            </span>
                            <span className="text-sm font-semibold text-[#111827]">{entry.username}</span>
                            {entry.me && (
                              <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                                You
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap text-sm font-bold tabular-nums text-[#0F766E]">
                          {entry.points}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap text-sm font-semibold tabular-nums text-[#111827]">
                          {entry.solvedCount}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap text-xs font-medium tabular-nums">
                          <span className="text-emerald-700">{entry.easySolved}</span>
                          <span className="text-[#CBD2DC] mx-1">/</span>
                          <span className="text-amber-700">{entry.mediumSolved}</span>
                          <span className="text-[#CBD2DC] mx-1">/</span>
                          <span className="text-red-700">{entry.hardSolved}</span>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap text-xs font-semibold tabular-nums text-amber-700">
                          {entry.firstAttemptCount}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap text-xs font-semibold tabular-nums text-emerald-700">
                          {entry.streakCount}d
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default LeaderboardPage;
