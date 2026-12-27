import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { api } from '../services/api';

const formatDuration = (secs) => {
  const s = Math.max(0, Math.round(secs || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}m ${String(r).padStart(2, '0')}s`;
};

const renderFormattedText = (text) => {
  if (!text) return null;
  const parts = String(text).split(/(`[^`]+`)/g);
  return parts.map((part, idx) =>
    part.startsWith('`') && part.endsWith('`') ? (
      <code
        key={idx}
        className="rounded bg-slate-800/90 px-1.5 py-0.5 font-mono text-[12px] text-cyan-300 border border-slate-700/70"
      >
        {part.slice(1, -1)}
      </code>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
};

const SUBJECT_LABELS = {
  JAVA: 'Java',
  OOP: 'OOP',
  DBMS: 'DBMS',
  SQL: 'SQL',
  OS: 'Operating Systems',
  CN: 'Computer Networks',
  PSEUDOCODE: 'Pseudocode',
  APTITUDE: 'Aptitude',
};

export default function MockScorecardPage() {
  const { attemptId } = useParams();
  const [card, setCard] = useState(null);
  const [lb, setLb] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await api.getMockScorecard(attemptId);
        if (!active) return;
        setCard(data);
        try {
          const lbData = await api.getMockTestLeaderboard(data.testSlug);
          if (active) setLb(lbData);
        } catch {
          // Non-fatal
        }
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || 'Failed to load scorecard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [attemptId]);

  const filteredMcqs = useMemo(() => {
    if (!card?.mcqReview) return [];
    if (filter === 'CORRECT') return card.mcqReview.filter((q) => q.correct);
    if (filter === 'INCORRECT') return card.mcqReview.filter((q) => q.selectedIndex !== null && !q.correct);
    if (filter === 'UNANSWERED') return card.mcqReview.filter((q) => q.selectedIndex === null);
    return card.mcqReview;
  }, [card, filter]);

  const pct = card && card.maxScore > 0 ? Math.round((card.totalScore / card.maxScore) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-100">
        <Navbar />
        <div className="py-24 text-center text-sm text-slate-400">Calculating your placement scorecard...</div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-100">
        <Navbar />
        <div className="mx-auto max-w-md py-24 px-4 text-center">
          <p className="text-sm text-rose-300 mb-4">{error || 'Scorecard not found.'}</p>
          <Link to="/mock-tests" className="rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-300">
            ← Back to Mock Tests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(56,189,248,0.12),transparent_36%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_32%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />
      <Navbar />

      <main className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link to="/mock-tests" className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300">
          ← Back to Mock Placement Tests
        </Link>

        {/* Hero Score Card */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/75 p-6 backdrop-blur-xl shadow-2xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  card.status === 'EXPIRED'
                    ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                    : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                }`}>
                  {card.status === 'EXPIRED' ? 'Auto-Submitted (Time Up)' : 'Submitted'}
                </span>
                {card.countsForLeaderboard ? (
                  <span className="rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
                    Ranked Attempt #{card.rank || '—'} of {card.totalParticipants}
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[10px] font-semibold text-slate-300">
                    Practice Retake
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">{card.testTitle}</h1>
              <p className="mt-1 text-xs text-slate-400">
                Completed in <span className="text-slate-200 font-semibold">{formatDuration(card.timeTakenSeconds)}</span>
                {' · '}Tab switches recorded: <span className={card.tabSwitches > 0 ? 'text-amber-300 font-semibold' : 'text-emerald-300 font-semibold'}>{card.tabSwitches}</span>
              </p>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-center">
                <p className="text-4xl font-extrabold text-white">
                  {card.totalScore}
                  <span className="text-lg font-semibold text-slate-400">/{card.maxScore}</span>
                </p>
                <p className="text-xs font-semibold text-cyan-300">{pct}% Overall</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5">
                  <p className="text-base font-bold text-cyan-300">{card.mcqScore}/{card.maxMcqScore}</p>
                  <p className="text-[10px] text-slate-400">MCQ Score</p>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-4 py-2.5">
                  <p className="text-base font-bold text-emerald-300">{card.codingScore}/{card.maxCodingScore}</p>
                  <p className="text-[10px] text-slate-400">Coding Score</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subject Breakdown & Coding Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {card.subjectBreakdown && card.subjectBreakdown.length > 0 && (
            <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-white">Subject-wise Accuracy</h2>
                <span className="text-[11px] text-slate-400">
                  {card.mcqCorrect}/{card.mcqTotal} correct
                </span>
              </div>
              <div className="space-y-3">
                {card.subjectBreakdown.map((s) => (
                  <div key={s.subject}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-slate-200">{SUBJECT_LABELS[s.subject] || s.subject}</span>
                      <span className="text-slate-400">
                        {s.correct}/{s.total} ({s.accuracyPercent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          s.accuracyPercent >= 70
                            ? 'bg-emerald-400'
                            : s.accuracyPercent >= 40
                            ? 'bg-amber-400'
                            : 'bg-rose-400'
                        }`}
                        style={{ width: `${Math.min(100, s.accuracyPercent)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  to="/patterns"
                  className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-300 hover:bg-cyan-500/20"
                >
                  Revise DSA Patterns →
                </Link>
                {card.companySlug && (
                  <Link
                    to={`/companies/${card.companySlug}`}
                    className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    Practice {card.companySlug.toUpperCase()} Pool →
                  </Link>
                )}
              </div>
            </section>
          )}

          {/* Coding Results */}
          <section className={`rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl ${
            (!card.subjectBreakdown || card.subjectBreakdown.length === 0) ? 'lg:col-span-2' : ''
          }`}>
            <h2 className="text-sm font-bold text-white mb-4">Coding Round Breakdown</h2>
            <div className="space-y-3">
              {(card.codingResults || []).map((c) => {
                const statusCls =
                  c.bestStatus === 'ACCEPTED'
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : c.bestStatus === 'NOT_ATTEMPTED'
                    ? 'border-slate-700 bg-slate-800 text-slate-400'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300';
                return (
                  <div
                    key={c.title}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-white">{c.title}</p>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCls}`}>
                          {c.bestStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        {c.totalCount > 0 ? `${c.bestPassedCount}/${c.totalCount} tests passed` : 'No graded test count'}
                        {' · '}{c.attempts} attempt{c.attempts === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold text-emerald-300">
                        {c.earnedPoints}/{c.maxPoints} pts
                      </span>
                      {c.problemId && (
                        <Link
                          to={`/editor?problemId=${c.problemId}`}
                          className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-cyan-500/40 hover:text-cyan-300"
                        >
                          Open IDE
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Full MCQ Review */}
        {card.mcqReview && card.mcqReview.length > 0 && (
          <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold text-white">MCQ Solutions & Explanations</h2>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'INCORRECT', 'CORRECT', 'UNANSWERED'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-all ${
                      filter === f
                        ? 'border-sky-400/50 bg-sky-500/20 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {f === 'ALL' ? `All (${card.mcqReview.length})` : f.charAt(0) + f.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredMcqs.map((q, idx) => (
                <div key={q.code} className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-cyan-300">
                        {SUBJECT_LABELS[q.subject] || q.subject}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {q.difficulty}
                      </span>
                    </div>
                    <span className={`text-[11px] font-semibold ${
                      q.correct ? 'text-emerald-300' : q.selectedIndex === null ? 'text-slate-400' : 'text-rose-300'
                    }`}>
                      {q.correct ? '✓ Correct (+2)' : q.selectedIndex === null ? 'Unanswered (0)' : '✗ Incorrect (0)'}
                    </span>
                  </div>

                  <p className="text-sm text-slate-100 whitespace-pre-line leading-relaxed mb-3">
                    {renderFormattedText(q.question)}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctIndex;
                      const isPicked = optIdx === q.selectedIndex;
                      let cls = 'border-slate-800 bg-slate-900/60 text-slate-300';
                      if (isCorrect) cls = 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200';
                      else if (isPicked && !isCorrect) cls = 'border-rose-500/50 bg-rose-500/15 text-rose-200';
                      return (
                        <div key={optIdx} className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${cls}`}>
                          <span className="font-bold">{String.fromCharCode(65 + optIdx)}.</span>
                          <span className="flex-1">{renderFormattedText(opt)}</span>
                          {isCorrect && <span className="text-[10px] font-bold">✓</span>}
                          {isPicked && !isCorrect && <span className="text-[10px] font-bold">Your pick</span>}
                        </div>
                      );
                    })}
                  </div>

                  <p className="text-xs text-slate-400 bg-slate-900/80 border border-slate-800/80 rounded-lg px-3 py-2 leading-relaxed">
                    <span className="font-semibold text-cyan-300">Explanation:</span>{' '}
                    {renderFormattedText(q.explanation)}
                  </p>
                </div>
              ))}
              {filteredMcqs.length === 0 && (
                <p className="text-center py-6 text-xs text-slate-400">No questions match this filter.</p>
              )}
            </div>
          </section>
        )}

        {/* Inline Test Leaderboard */}
        {lb && lb.entries && lb.entries.length > 0 && (
          <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl">
            <h2 className="text-sm font-bold text-white mb-3">Leaderboard — {lb.testTitle}</h2>
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[10px]">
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
                  {lb.entries.slice(0, 20).map((row) => (
                    <tr
                      key={`${row.rank}-${row.userId}`}
                      className={row.isCurrentUser ? 'bg-sky-500/10 text-white font-semibold' : 'text-slate-300'}
                    >
                      <td className="px-3 py-2.5 font-bold">#{row.rank}</td>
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
          </section>
        )}
      </main>
    </div>
  );
}
