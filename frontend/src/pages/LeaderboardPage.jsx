import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const PODIUM_STYLES = {
  1: {
    card: 'border-amber-400/50 bg-gradient-to-b from-amber-500/15 to-slate-900/80 shadow-amber-500/10',
    badge: 'bg-amber-400 text-slate-950',
    label: '#1 Leader',
  },
  2: {
    card: 'border-slate-400/40 bg-gradient-to-b from-slate-400/10 to-slate-900/80',
    badge: 'bg-slate-300 text-slate-950',
    label: '#2 Runner-up',
  },
  3: {
    card: 'border-orange-500/40 bg-gradient-to-b from-orange-500/10 to-slate-900/80',
    badge: 'bg-orange-400 text-slate-950',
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
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(245,158,11,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Leaderboard
              </h1>
              {data?.periodLabel && (
                <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300">
                  {data.periodLabel} · {data.totalRankedUsers} ranked
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-300">
              Compete on consistency and problem difficulty — every unique accepted problem counts once.
            </p>
          </div>

          {/* Period Toggle */}
          <div className="self-start md:self-auto flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
            {[
              { key: 'monthly', label: 'This Month' },
              { key: 'all', label: 'All Time' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setPeriod(tab.key)}
                className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                  period === tab.key
                    ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Points Rules Bar */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 px-5 py-3.5 mb-6 backdrop-blur-xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3 font-semibold">
            <span className="text-slate-400 uppercase tracking-wider text-[10px]">Scoring</span>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-emerald-300">Easy +10</span>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-amber-300">Medium +25</span>
            <span className="rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-rose-300">Hard +50</span>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-cyan-300">1st-Attempt Bonus +5</span>
          </div>
          <span className="text-[11px] text-slate-400">
            Tie-break: Hard solved → Medium solved → Earliest completion
          </span>
        </section>

        {/* My Standing Card */}
        {isAuth && myEntry && (
          <section className="rounded-2xl border border-sky-500/30 bg-sky-950/20 p-5 mb-6 backdrop-blur-xl">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your Rank</p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {myEntry.rank > 0 ? `#${myEntry.rank}` : 'Unranked'}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Points</p>
                <p className="mt-1 text-2xl font-bold text-cyan-300">{myEntry.points}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Solved</p>
                <p className="mt-1 text-xl font-bold text-white">{myEntry.solvedCount}</p>
                <p className="text-[11px] text-slate-400">
                  <span className="text-emerald-300">E {myEntry.easySolved}</span> ·{' '}
                  <span className="text-amber-300">M {myEntry.mediumSolved}</span> ·{' '}
                  <span className="text-rose-300">H {myEntry.hardSolved}</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">1st-Try Bonus</p>
                <p className="mt-1 text-xl font-bold text-amber-300">{myEntry.firstAttemptCount}</p>
                <p className="text-[11px] text-slate-400">+{myEntry.firstAttemptCount * 5} pts</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Streak</p>
                <p className="mt-1 text-xl font-bold text-emerald-300">{myEntry.streakCount}d</p>
              </div>
            </div>
          </section>
        )}

        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs text-slate-300">Loading leaderboard...</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-sm text-rose-200">
            {error}
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-12 text-center backdrop-blur-xl">
            <p className="text-base font-bold text-white">No ranked solves yet for {data?.periodLabel}.</p>
            <p className="mt-1 text-sm text-slate-400">
              Be the first on the board — solve any problem from the placement pool to earn points.
            </p>
            <Link
              to="/patterns"
              className="mt-4 inline-flex items-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 hover:text-white transition-all"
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
                      className={`rounded-2xl border p-5 backdrop-blur-xl shadow-lg ${style.card}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${style.badge}`}>
                          {style.label}
                        </span>
                        <span className="text-lg font-bold text-white">{entry.points} pts</span>
                      </div>
                      <div className="mt-3 flex items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-sm font-bold text-cyan-300">
                          {entry.username.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">
                            {entry.username} {entry.me && <span className="text-xs text-cyan-300">(You)</span>}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {entry.solvedCount} solved · {entry.streakCount}d streak
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center gap-2 text-[11px] font-medium">
                        <span className="text-emerald-300">E {entry.easySolved}</span>
                        <span className="text-amber-300">M {entry.mediumSolved}</span>
                        <span className="text-rose-300">H {entry.hardSolved}</span>
                        <span className="text-cyan-300 ml-auto">★ {entry.firstAttemptCount} 1st-try</span>
                      </div>
                    </div>
                  );
                })}
              </section>
            )}

            {/* Full Ranking Table */}
            <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/30 backdrop-blur-xl">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-800/80">
                  <thead className="bg-slate-950/80">
                    <tr>
                      <th className="w-20 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Rank</th>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">Student</th>
                      <th className="w-28 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Points</th>
                      <th className="w-24 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Solved</th>
                      <th className="w-36 px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">E / M / H</th>
                      <th className="w-28 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">1st-Try</th>
                      <th className="w-24 px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">Streak</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {entries.map((entry) => (
                      <tr
                        key={entry.userId}
                        className={`transition-colors ${
                          entry.me ? 'bg-sky-500/10 hover:bg-sky-500/15' : 'hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className={`inline-flex h-7 min-w-[2rem] items-center justify-center rounded-lg px-2 text-xs font-bold font-mono ${
                            entry.rank === 1
                              ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                              : entry.rank === 2
                              ? 'bg-slate-300/20 text-slate-200 border border-slate-300/30'
                              : entry.rank === 3
                              ? 'bg-orange-400/20 text-orange-300 border border-orange-400/30'
                              : 'text-slate-400'
                          }`}>
                            #{entry.rank}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-cyan-300">
                              {entry.username.charAt(0).toUpperCase()}
                            </span>
                            <span className="text-sm font-semibold text-white">{entry.username}</span>
                            {entry.me && (
                              <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                                You
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap text-sm font-bold text-cyan-300">
                          {entry.points}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap text-sm font-semibold text-slate-100">
                          {entry.solvedCount}
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-xs font-medium">
                          <span className="text-emerald-300">{entry.easySolved}</span>
                          <span className="text-slate-600 mx-1">/</span>
                          <span className="text-amber-300">{entry.mediumSolved}</span>
                          <span className="text-slate-600 mx-1">/</span>
                          <span className="text-rose-300">{entry.hardSolved}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap text-xs font-semibold text-amber-300">
                          {entry.firstAttemptCount}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap text-xs font-semibold text-emerald-300">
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
