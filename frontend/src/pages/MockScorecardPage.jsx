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
        className="rounded bg-[#F1F3F6] px-1.5 py-0.5 font-mono text-[12px] text-[#0F766E] border border-[#E4E7EC]"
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
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
        <Navbar />
        <div className="py-24 text-center text-sm text-[#6B7280]">Calculating your placement scorecard...</div>
      </div>
    );
  }

  if (error || !card) {
    return (
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
        <Navbar />
        <div className="mx-auto max-w-md py-24 px-4 text-center">
          <p className="text-sm text-[#B91C1C] mb-4">{error || 'Scorecard not found.'}</p>
          <Link to="/mock-tests" className="inline-flex rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60">
            ← Back to Mock Tests
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <Link to="/mock-tests" className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:text-[#0D645E]">
          ← Back to Mock Placement Tests
        </Link>

        {/* Hero Score Card */}
        <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                  card.status === 'EXPIRED'
                    ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                    : 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                }`}>
                  {card.status === 'EXPIRED' ? 'Auto-Submitted (Time Up)' : 'Submitted'}
                </span>
                {card.countsForLeaderboard ? (
                  <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-0.5 text-[10px] font-semibold text-[#1D4ED8] tabular-nums">
                    Ranked Attempt #{card.rank || '—'} of {card.totalParticipants}
                  </span>
                ) : (
                  <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                    Practice Retake
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#111827]">{card.testTitle}</h1>
              <p className="mt-1 text-xs text-[#6B7280] tabular-nums">
                Completed in <span className="text-[#111827] font-semibold">{formatDuration(card.timeTakenSeconds)}</span>
                {' · '}Tab switches recorded: <span className={card.tabSwitches > 0 ? 'text-[#B45309] font-semibold' : 'text-[#047857] font-semibold'}>{card.tabSwitches}</span>
              </p>
            </div>

            <div className="flex items-center gap-5 tabular-nums">
              <div className="text-center">
                <p className="text-4xl font-extrabold text-[#111827]">
                  {card.totalScore}
                  <span className="text-lg font-semibold text-[#6B7280]">/{card.maxScore}</span>
                </p>
                <p className="text-xs font-semibold text-[#0F766E]">{pct}% Overall</p>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-center">
                <div className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2.5">
                  <p className="text-base font-bold text-[#0F766E]">{card.mcqScore}/{card.maxMcqScore}</p>
                  <p className="text-[10px] text-[#6B7280]">MCQ Score</p>
                </div>
                <div className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2.5">
                  <p className="text-base font-bold text-[#047857]">{card.codingScore}/{card.maxCodingScore}</p>
                  <p className="text-[10px] text-[#6B7280]">Coding Score</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Subject Breakdown & Coding Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {card.subjectBreakdown && card.subjectBreakdown.length > 0 && (
            <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-[#111827]">Subject-wise Accuracy</h2>
                <span className="text-[11px] tabular-nums text-[#6B7280]">
                  {card.mcqCorrect}/{card.mcqTotal} correct
                </span>
              </div>
              <div className="space-y-3">
                {card.subjectBreakdown.map((s) => (
                  <div key={s.subject}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-medium text-[#111827]">{SUBJECT_LABELS[s.subject] || s.subject}</span>
                      <span className="tabular-nums text-[#6B7280]">
                        {s.correct}/{s.total} ({s.accuracyPercent}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F1F3F6] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          s.accuracyPercent >= 70
                            ? 'bg-[#047857]'
                            : s.accuracyPercent >= 40
                            ? 'bg-[#D97706]'
                            : 'bg-[#DC2626]'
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
                  className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1.5 text-[11px] font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60"
                >
                  Revise DSA Patterns →
                </Link>
                {card.companySlug && (
                  <Link
                    to={`/companies/${card.companySlug}`}
                    className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-[11px] font-semibold text-[#047857] hover:bg-[#D1FAE5]/70"
                  >
                    Practice {card.companySlug.toUpperCase()} Pool →
                  </Link>
                )}
              </div>
            </section>
          )}

          {/* Coding Results */}
          <section className={`rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm ${
            (!card.subjectBreakdown || card.subjectBreakdown.length === 0) ? 'lg:col-span-2' : ''
          }`}>
            <h2 className="text-sm font-bold text-[#111827] mb-4">Coding Round Breakdown</h2>
            <div className="space-y-3">
              {(card.codingResults || []).map((c) => {
                const statusCls =
                  c.bestStatus === 'ACCEPTED'
                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                    : c.bestStatus === 'NOT_ATTEMPTED'
                    ? 'border-[#E4E7EC] bg-[#F1F3F6] text-[#6B7280]'
                    : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]';
                return (
                  <div
                    key={c.title}
                    className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold text-[#111827]">{c.title}</p>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusCls}`}>
                          {c.bestStatus.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs tabular-nums text-[#6B7280]">
                        {c.totalCount > 0 ? `${c.bestPassedCount}/${c.totalCount} tests passed` : 'No graded test count'}
                        {' · '}{c.attempts} attempt{c.attempts === 1 ? '' : 's'}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold tabular-nums text-[#047857]">
                        {c.earnedPoints}/{c.maxPoints} pts
                      </span>
                      {c.problemId && (
                        <Link
                          to={`/editor?problemId=${c.problemId}`}
                          className="rounded-lg border border-[#CBD2DC] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111827] hover:border-[#99F6E4] hover:text-[#0F766E]"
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
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="text-sm font-bold text-[#111827]">MCQ Solutions & Explanations</h2>
              <div className="flex flex-wrap gap-1.5">
                {['ALL', 'INCORRECT', 'CORRECT', 'UNANSWERED'].map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                      filter === f
                        ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-[#E4E7EC] bg-white text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {f === 'ALL' ? `All (${card.mcqReview.length})` : f.charAt(0) + f.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredMcqs.map((q, idx) => (
                <div key={q.code} className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold tabular-nums text-[#6B7280]">#{idx + 1}</span>
                      <span className="rounded bg-[#F0FDFA] border border-[#99F6E4] px-2 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                        {SUBJECT_LABELS[q.subject] || q.subject}
                      </span>
                      <span className="rounded bg-white border border-[#E4E7EC] px-2 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                        {q.difficulty}
                      </span>
                    </div>
                    <span className={`text-[11px] font-semibold ${
                      q.correct ? 'text-[#047857]' : q.selectedIndex === null ? 'text-[#6B7280]' : 'text-[#B91C1C]'
                    }`}>
                      {q.correct ? '✓ Correct (+2)' : q.selectedIndex === null ? 'Unanswered (0)' : '✗ Incorrect (0)'}
                    </span>
                  </div>

                  <p className="text-sm text-[#111827] whitespace-pre-line leading-relaxed mb-3">
                    {renderFormattedText(q.question)}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = optIdx === q.correctIndex;
                      const isPicked = optIdx === q.selectedIndex;
                      let cls = 'border-[#E4E7EC] bg-white text-[#374151]';
                      if (isCorrect) cls = 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]';
                      else if (isPicked && !isCorrect) cls = 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]';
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

                  <p className="text-xs text-[#4B5563] bg-white border border-[#E4E7EC] rounded-lg px-3 py-2 leading-relaxed">
                    <span className="font-semibold text-[#0F766E]">Explanation:</span>{' '}
                    {renderFormattedText(q.explanation)}
                  </p>
                </div>
              ))}
              {filteredMcqs.length === 0 && (
                <p className="text-center py-6 text-xs text-[#6B7280]">No questions match this filter.</p>
              )}
            </div>
          </section>
        )}

        {/* Inline Test Leaderboard */}
        {lb && lb.entries && lb.entries.length > 0 && (
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
            <h2 className="text-sm font-bold text-[#111827] mb-3">Leaderboard — {lb.testTitle}</h2>
            <div className="overflow-x-auto rounded-lg border border-[#E4E7EC]">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-[#F8FAFC] text-[#6B7280] uppercase tracking-wider text-[10px] border-b border-[#E4E7EC]">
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
                  {lb.entries.slice(0, 20).map((row) => (
                    <tr
                      key={`${row.rank}-${row.userId}`}
                      className={row.isCurrentUser ? 'bg-[#F0FDFA] text-[#111827] font-semibold' : 'text-[#374151] hover:bg-[#F8FAFC]'}
                    >
                      <td className="px-3 py-2.5 font-bold">#{row.rank}</td>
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
          </section>
        )}
      </main>
    </div>
  );
}
