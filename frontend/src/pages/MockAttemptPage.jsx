import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import CodeEditor, { LANGUAGE_TEMPLATES } from '../components/CodeEditor';
import { getProblemStarterCode } from '../utils/starterCodeTemplates';
import { api } from '../services/api';

const TERMINAL_STATUSES = new Set([
  'ACCEPTED',
  'WRONG_ANSWER',
  'COMPILE_ERROR',
  'COMPILATION_ERROR',
  'TIME_LIMIT_EXCEEDED',
  'TIMEOUT',
  'RUNTIME_ERROR',
  'SUCCESS',
  'ERROR',
]);

const SUBJECT_LABELS = {
  JAVA: 'Java',
  OOP: 'OOP',
  DBMS: 'DBMS',
  SQL: 'SQL',
  OS: 'OS',
  CN: 'CN',
  PSEUDOCODE: 'Pseudocode',
  APTITUDE: 'Aptitude',
};

const formatClock = (secs) => {
  const s = Math.max(0, Math.floor(secs || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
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

export default function MockAttemptPage() {
  const { attemptId } = useParams();
  const navigate = useNavigate();

  const [attempt, setAttempt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Navigation & MCQ state
  const [section, setSection] = useState('MCQ'); // MCQ | CODING
  const [mcqIdx, setMcqIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [tabSwitches, setTabSwitches] = useState(0);
  const [saveState, setSaveState] = useState('Saved');

  // Timer state (server-anchored)
  const [secondsLeft, setSecondsLeft] = useState(null);
  const serverDeadlineRef = useRef(null);
  const autoSubmittedRef = useRef(false);
  const saveTimerRef = useRef(null);

  // Submit modal
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Coding round state
  const [activeCodingIdx, setActiveCodingIdx] = useState(0);
  const [problemDetails, setProblemDetails] = useState({});
  const [codingProgress, setCodingProgress] = useState({});
  const [language, setLanguage] = useState('java');
  const [codeDrafts, setCodeDrafts] = useState({});
  const [isRunning, setIsRunning] = useState(false);
  const [isCodeSubmitting, setIsCodeSubmitting] = useState(false);
  const [runOutput, setRunOutput] = useState(null);
  const [customInput, setCustomInput] = useState('');

  const answersRef = useRef(answers);
  const tabSwitchesRef = useRef(tabSwitches);
  useEffect(() => { answersRef.current = answers; }, [answers]);
  useEffect(() => { tabSwitchesRef.current = tabSwitches; }, [tabSwitches]);

  // Initial load
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        setError('');
        const state = await api.getMockAttempt(attemptId);
        if (!active) return;

        if (state.status !== 'IN_PROGRESS') {
          navigate(`/mock-tests/attempts/${attemptId}/scorecard`, { replace: true });
          return;
        }

        setAttempt(state);
        setAnswers(state.answers || {});
        setTabSwitches(state.tabSwitches || 0);
        setSection(state.mcqs && state.mcqs.length > 0 ? 'MCQ' : 'CODING');

        // Compute remaining seconds relative to server clock so client skew can't break timer
        const serverNow = new Date(state.serverTime).getTime();
        const serverExpires = new Date(state.expiresAt).getTime();
        const remainingMs = Math.max(0, serverExpires - serverNow);
        serverDeadlineRef.current = Date.now() + remainingMs;
        setSecondsLeft(Math.ceil(remainingMs / 1000));

        // Seed coding progress snapshot
        const progMap = {};
        (state.codingProblems || []).forEach((cp) => {
          progMap[cp.problemId] = {
            bestPassedCount: cp.bestPassedCount || 0,
            totalCount: cp.totalCount || 0,
            bestStatus: cp.bestStatus || 'NOT_ATTEMPTED',
            attempts: cp.attempts || 0,
            earnedPoints: cp.earnedPoints || 0,
            points: cp.points || 0,
          };
        });
        setCodingProgress(progMap);
      } catch (err) {
        if (!active) return;
        setError(err?.response?.data?.message || 'Could not load mock test attempt.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [attemptId, navigate]);

  const performSubmit = useCallback(async () => {
    if (autoSubmittedRef.current) return;
    autoSubmittedRef.current = true;
    setSubmitting(true);
    try {
      await api.submitMockTest(attemptId, answersRef.current, tabSwitchesRef.current);
      navigate(`/mock-tests/attempts/${attemptId}/scorecard`, { replace: true });
    } catch (err) {
      autoSubmittedRef.current = false;
      setSubmitting(false);
      setError(err?.response?.data?.message || 'Failed to submit attempt.');
    }
  }, [attemptId, navigate]);

  // Countdown tick
  useEffect(() => {
    if (!serverDeadlineRef.current || !attempt) return;
    const id = setInterval(() => {
      const rem = Math.max(0, Math.ceil((serverDeadlineRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0 && !autoSubmittedRef.current) {
        clearInterval(id);
        performSubmit();
      }
    }, 500);
    return () => clearInterval(id);
  }, [attempt, performSubmit]);

  // Persist draft helper (debounced)
  const queueSave = useCallback((nextAnswers, nextSwitches) => {
    setSaveState('Saving...');
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      try {
        const res = await api.saveMockProgress(attemptId, nextAnswers, nextSwitches);
        if (res.expired) {
          navigate(`/mock-tests/attempts/${attemptId}/scorecard`, { replace: true });
          return;
        }
        setSaveState('Saved');
      } catch {
        setSaveState('Offline');
      }
    }, 600);
  }, [attemptId, navigate]);

  // Cleanup debounce timer
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Lightweight tab-switch counter
  useEffect(() => {
    if (!attempt) return;
    const onVisibility = () => {
      if (document.hidden) {
        setTabSwitches((prev) => {
          const next = prev + 1;
          queueSave(answersRef.current, next);
          return next;
        });
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [attempt, queueSave]);

  const handleSelectOption = (code, optIdx) => {
    setAnswers((prev) => {
      const next = { ...prev, [code]: optIdx };
      queueSave(next, tabSwitchesRef.current);
      return next;
    });
  };

  const handleClearOption = (code) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[code];
      queueSave(next, tabSwitchesRef.current);
      return next;
    });
  };

  // Load coding problem details lazily
  const activeCoding = attempt?.codingProblems?.[activeCodingIdx] || null;
  const activeProblemId = activeCoding?.problemId || null;

  useEffect(() => {
    if (!activeProblemId) return;
    if (problemDetails[activeProblemId]) {
      setCustomInput(problemDetails[activeProblemId]?.sampleTestCases?.[0]?.input || '');
      return;
    }
    let active = true;
    api.getProblemById(activeProblemId)
      .then((data) => {
        if (!active) return;
        setProblemDetails((prev) => ({ ...prev, [activeProblemId]: data }));
        setCustomInput(data?.sampleTestCases?.[0]?.input || '');
      })
      .catch(() => {});
    return () => { active = false; };
  }, [activeProblemId, problemDetails]);

  const activeProblem = activeProblemId ? problemDetails[activeProblemId] : null;
  const draftKey = activeProblemId ? `${activeProblemId}:${language}` : '';
  const currentCode = useMemo(() => {
    if (!draftKey) return '';
    if (Object.prototype.hasOwnProperty.call(codeDrafts, draftKey)) {
      return codeDrafts[draftKey];
    }
    if (activeProblem) {
      return getProblemStarterCode(activeProblem, language) || LANGUAGE_TEMPLATES[language] || '';
    }
    return LANGUAGE_TEMPLATES[language] || '';
  }, [draftKey, codeDrafts, activeProblem, language]);

  const setCurrentCode = (val) => {
    if (!draftKey) return;
    setCodeDrafts((prev) => ({ ...prev, [draftKey]: val }));
  };

  const subscribeToVerdict = (submissionId, onDone, onFail) => {
    let settled = false;
    let fallbackInterval = null;
    const es = api.streamSubmissionStatus(submissionId);

    const cleanup = () => {
      if (fallbackInterval) clearInterval(fallbackInterval);
      es.close();
    };
    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      onFail(new Error('Execution timed out after 60s.'));
    }, 60000);

    const finish = (raw) => {
      if (settled || !TERMINAL_STATUSES.has(raw.status)) return;
      settled = true;
      clearTimeout(timeoutId);
      cleanup();
      onDone(raw);
    };

    es.addEventListener('verdict', (event) => {
      try {
        finish(JSON.parse(event.data));
      } catch {}
    });

    es.onerror = () => {
      if (settled) return;
      if (es.readyState === EventSource.CLOSED && !fallbackInterval) {
        fallbackInterval = setInterval(async () => {
          try {
            const status = await api.getSubmissionStatus(submissionId);
            if (status.status !== 'PENDING' && status.status !== 'RUNNING') {
              finish(status);
            }
          } catch (err) {
            if (!settled) {
              settled = true;
              clearTimeout(timeoutId);
              cleanup();
              onFail(err);
            }
          }
        }, 2000);
      }
    };
  };

  const handleRunCode = async () => {
    if (!activeProblemId) return;
    setIsRunning(true);
    setRunOutput({ status: 'RUNNING', text: 'Executing sample input...' });
    try {
      const res = await api.runCode(currentCode, language, customInput, activeProblemId);
      if (res.submissionId) {
        subscribeToVerdict(
          res.submissionId,
          (finalRes) => {
            setIsRunning(false);
            setRunOutput({
              status: finalRes.status,
              text: finalRes.output || finalRes.errorDetails || finalRes.errorMessage || '',
            });
          },
          (err) => {
            setIsRunning(false);
            setRunOutput({ status: 'ERROR', text: err.message });
          }
        );
      } else {
        setIsRunning(false);
        setRunOutput({ status: res.status || 'SUCCESS', text: res.output || '' });
      }
    } catch (err) {
      setIsRunning(false);
      setRunOutput({ status: 'ERROR', text: err?.response?.data?.message || 'Run failed.' });
    }
  };

  const handleSubmitCode = async () => {
    if (!activeProblemId) return;
    setIsCodeSubmitting(true);
    setRunOutput({ status: 'RUNNING', text: 'Grading against hidden & sample test cases...' });
    try {
      const res = await api.submitCode(currentCode, language, activeProblemId);
      if (res.submissionId) {
        subscribeToVerdict(
          res.submissionId,
          (finalRes) => {
            setIsCodeSubmitting(false);
            const passed = finalRes.passedCount ?? 0;
            const total = finalRes.totalCount ?? 0;
            const maxPts = activeCoding.points || 30;
            const earned =
              finalRes.status === 'ACCEPTED'
                ? maxPts
                : total > 0
                ? Math.round((maxPts * Math.min(passed, total)) / total)
                : 0;

            setCodingProgress((prev) => {
              const cur = prev[activeProblemId] || { bestPassedCount: 0, totalCount: 0, earnedPoints: 0, attempts: 0, points: maxPts };
              const better = earned > cur.earnedPoints || (earned === cur.earnedPoints && passed > cur.bestPassedCount);
              return {
                ...prev,
                [activeProblemId]: {
                  ...cur,
                  attempts: cur.attempts + 1,
                  bestPassedCount: better ? passed : cur.bestPassedCount,
                  totalCount: total > 0 ? total : cur.totalCount,
                  earnedPoints: Math.max(cur.earnedPoints, earned),
                  bestStatus: finalRes.status === 'ACCEPTED' ? 'ACCEPTED' : better ? finalRes.status : cur.bestStatus,
                },
              };
            });

            setRunOutput({
              status: finalRes.status,
              passedCount: passed,
              totalCount: total,
              earnedPoints: earned,
              maxPoints: maxPts,
              text: finalRes.errorDetails || finalRes.errorMessage || finalRes.output || '',
            });
          },
          (err) => {
            setIsCodeSubmitting(false);
            setRunOutput({ status: 'ERROR', text: err.message });
          }
        );
      } else {
        setIsCodeSubmitting(false);
      }
    } catch (err) {
      setIsCodeSubmitting(false);
      setRunOutput({ status: 'ERROR', text: err?.response?.data?.message || 'Submission failed.' });
    }
  };

  if (loading) {
    return (
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#0F766E] border-t-transparent" />
          <p className="mt-3 text-xs text-[#6B7280]">Loading your mock assessment...</p>
        </div>
      </div>
    );
  }

  if (error && !attempt) {
    return (
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827] flex items-center justify-center p-4">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 text-center max-w-md shadow-sm">
          <p className="text-sm text-[#B91C1C] mb-4">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/mock-tests')}
            className="rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-4 py-2 text-xs font-semibold text-[#0F766E] hover:bg-[#CCFBF1]/60"
          >
            ← Back to Mock Tests
          </button>
        </div>
      </div>
    );
  }

  const mcqs = attempt?.mcqs || [];
  const codingList = attempt?.codingProblems || [];
  const currentMcq = mcqs[mcqIdx] || null;
  const answeredCount = mcqs.filter((m) => answers[m.code] !== undefined).length;
  const attemptedCodingCount = codingList.filter((c) => (codingProgress[c.problemId]?.attempts || 0) > 0).length;
  const lowTime = secondsLeft !== null && secondsLeft <= 300;

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827] flex flex-col">
      {/* Sticky Assessment Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#111827]">{attempt.testTitle}</p>
            <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
              <span>{saveState}</span>
              <span>·</span>
              <span className={tabSwitches > 0 ? 'text-[#B45309] font-semibold' : ''}>
                Tab switches: {tabSwitches}
              </span>
              {!attempt.countsForLeaderboard && (
                <>
                  <span>·</span>
                  <span className="text-[#6B7280]">Practice Retake</span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-bold tabular-nums ${
              lowTime
                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] animate-pulse'
                : 'border-[#E4E7EC] bg-[#F8FAFC] text-[#0F766E]'
            }`}>
              {secondsLeft !== null ? formatClock(secondsLeft) : '--:--'}
            </div>

            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="rounded-lg bg-[#047857] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#065F46] transition-colors"
            >
              Submit Test
            </button>
          </div>
        </div>

        {/* Section Tabs */}
        <div className="border-t border-[#E4E7EC] bg-[#F8FAFC] px-4">
          <div className="mx-auto flex max-w-[1600px] items-center gap-2 py-1.5">
            {mcqs.length > 0 && (
              <button
                type="button"
                onClick={() => setSection('MCQ')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors border ${
                  section === 'MCQ'
                    ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                    : 'border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                }`}
              >
                MCQs ({answeredCount}/{mcqs.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSection('CODING')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold tabular-nums transition-colors border ${
                section === 'CODING'
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                  : 'border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
              }`}
            >
              Coding Round ({attemptedCodingCount}/{codingList.length})
            </button>
          </div>
        </div>
      </header>

      {error && (
        <div className="mx-auto mt-3 max-w-[1600px] w-full px-4">
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2 text-xs text-[#B91C1C]">
            {error}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1600px] flex-1 p-4">
        {section === 'MCQ' && currentMcq && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
            {/* Palette */}
            <aside className="rounded-xl border border-[#E4E7EC] bg-white p-4 h-fit shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">Question Palette</h2>
                <span className="text-[11px] tabular-nums text-[#0F766E] font-semibold">{answeredCount}/{mcqs.length}</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {mcqs.map((m, idx) => {
                  const isAnswered = answers[m.code] !== undefined;
                  const isCurrent = idx === mcqIdx;
                  return (
                    <button
                      key={m.code}
                      type="button"
                      onClick={() => setMcqIdx(idx)}
                      className={`h-9 rounded-lg text-xs font-bold tabular-nums border transition-colors ${
                        isCurrent
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : isAnswered
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                          : 'border-[#E4E7EC] bg-[#F8FAFC] text-[#4B5563] hover:border-[#CBD2DC] hover:text-[#111827]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap gap-3 text-[10px] text-[#6B7280]">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#ECFDF5] border border-[#A7F3D0]" />Answered</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-[#F8FAFC] border border-[#CBD2DC]" />Unanswered</span>
              </div>
            </aside>

            {/* Active MCQ */}
            <section className="lg:col-span-3 rounded-xl border border-[#E4E7EC] bg-white p-6 flex flex-col justify-between min-h-[420px] shadow-sm">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold tabular-nums text-[#6B7280]">Question {mcqIdx + 1} of {mcqs.length}</span>
                    <span className="rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2.5 py-0.5 text-[10px] font-semibold text-[#0F766E]">
                      {SUBJECT_LABELS[currentMcq.subject] || currentMcq.subject}
                    </span>
                    <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                      {currentMcq.difficulty}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold tabular-nums text-[#047857]">+{attempt.mcqPoints} pts</span>
                </div>

                <div className="text-base text-[#111827] leading-relaxed whitespace-pre-line mb-6">
                  {renderFormattedText(currentMcq.question)}
                </div>

                <div className="space-y-2.5">
                  {currentMcq.options.map((opt, optIdx) => {
                    const selected = answers[currentMcq.code] === optIdx;
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => handleSelectOption(currentMcq.code, optIdx)}
                        className={`w-full text-left rounded-xl border px-4 py-3 text-sm flex items-start gap-3 transition-colors ${
                          selected
                            ? 'border-[#0F766E] bg-[#F0FDFA] text-[#111827]'
                            : 'border-[#E4E7EC] bg-white text-[#374151] hover:border-[#CBD2DC] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                          selected ? 'bg-[#0F766E] text-white' : 'bg-[#F1F3F6] text-[#4B5563]'
                        }`}>
                          {String.fromCharCode(65 + optIdx)}
                        </span>
                        <span className="leading-relaxed">{renderFormattedText(opt)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E7EC] pt-4">
                <button
                  type="button"
                  onClick={() => handleClearOption(currentMcq.code)}
                  disabled={answers[currentMcq.code] === undefined}
                  className="rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827] disabled:opacity-40"
                >
                  Clear Choice
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMcqIdx((i) => Math.max(0, i - 1))}
                    disabled={mcqIdx === 0}
                    className="rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F3F6] disabled:opacity-40"
                  >
                    ← Prev
                  </button>
                  {mcqIdx < mcqs.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setMcqIdx((i) => Math.min(mcqs.length - 1, i + 1))}
                      className="rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0D645E]"
                    >
                      Next →
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSection('CODING')}
                      className="rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46]"
                    >
                      Go to Coding Round →
                    </button>
                  )}
                </div>
              </div>
            </section>
          </div>
        )}

        {section === 'CODING' && activeCoding && (
          <div className="space-y-4">
            {/* Problem Picker Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {codingList.map((cp, idx) => {
                  const prog = codingProgress[cp.problemId] || {};
                  const active = idx === activeCodingIdx;
                  return (
                    <button
                      key={cp.problemId || cp.title}
                      type="button"
                      onClick={() => {
                        setActiveCodingIdx(idx);
                        setRunOutput(null);
                      }}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors flex items-center gap-2 ${
                        active
                          ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                          : 'border-[#E4E7EC] bg-white text-[#374151] hover:border-[#CBD2DC]'
                      }`}
                    >
                      <span>Q{idx + 1}: {cp.title}</span>
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        prog.bestStatus === 'ACCEPTED'
                          ? 'bg-[#ECFDF5] text-[#047857]'
                          : prog.attempts > 0
                          ? 'bg-[#FFFBEB] text-[#B45309]'
                          : 'bg-[#F1F3F6] text-[#6B7280]'
                      }`}>
                        {prog.earnedPoints || 0}/{cp.points} pts
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-1">
                {['java', 'python', 'cpp'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                      language === lang
                        ? 'bg-[#0F766E] text-white'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {lang === 'cpp' ? 'C++' : lang.charAt(0).toUpperCase() + lang.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Split Problem & Editor */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div className="lg:col-span-5 rounded-xl border border-[#E4E7EC] bg-white p-5 overflow-y-auto max-h-[70vh] space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-[#111827]">{activeCoding.title}</h2>
                  <span className="rounded-full border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-0.5 text-[10px] font-semibold text-[#4B5563]">
                    {activeCoding.difficulty}
                  </span>
                  <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[10px] font-semibold tabular-nums text-[#047857]">
                    {activeCoding.points} pts (partial credit)
                  </span>
                </div>

                {activeProblem ? (
                  <>
                    <div className="text-sm text-[#374151] whitespace-pre-line leading-relaxed">
                      {activeProblem.description}
                    </div>
                    {activeProblem.constraints && (
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">Constraints</p>
                        <pre className="rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-3 font-mono text-xs text-[#374151] whitespace-pre-wrap">
                          {activeProblem.constraints}
                        </pre>
                      </div>
                    )}
                    {activeProblem.sampleTestCases && activeProblem.sampleTestCases.length > 0 && (
                      <div className="space-y-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">Sample Cases</p>
                        {activeProblem.sampleTestCases.map((tc, i) => (
                          <div key={tc.id || i} className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-3 space-y-2 text-xs">
                            <p className="font-semibold text-[#111827]">Example {i + 1}</p>
                            <pre className="rounded-md border border-[#E4E7EC] bg-white p-2 font-mono text-[#111827] overflow-x-auto">{tc.input}</pre>
                            <pre className="rounded-md border border-[#E4E7EC] bg-white p-2 font-mono text-[#047857] overflow-x-auto">{tc.expectedOutput}</pre>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-[#6B7280]">Loading problem statement...</p>
                )}
              </div>

              <div className="lg:col-span-7 flex flex-col gap-3 min-h-[560px]">
                <div className="flex-1 min-h-[430px]">
                  <CodeEditor
                    code={currentCode}
                    setCode={setCurrentCode}
                    language={language}
                    setLanguage={setLanguage}
                    input={customInput}
                    setInput={setCustomInput}
                    onRun={handleRunCode}
                    onSubmit={handleSubmitCode}
                    isRunning={isRunning}
                    isSubmitting={isCodeSubmitting}
                    languageLabel={language === 'cpp' ? 'C++' : language.charAt(0).toUpperCase() + language.slice(1)}
                    isProblemMode={true}
                    onReset={() => {
                      const starter = activeProblem
                        ? getProblemStarterCode(activeProblem, language)
                        : LANGUAGE_TEMPLATES[language];
                      setCurrentCode(starter || '');
                    }}
                  />
                </div>

                {runOutput && (
                  <div className={`rounded-xl border p-4 text-xs ${
                    runOutput.status === 'ACCEPTED' || runOutput.status === 'SUCCESS'
                      ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                      : runOutput.status === 'RUNNING'
                      ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]'
                      : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <span className="font-bold uppercase tracking-wider">{runOutput.status.replace(/_/g, ' ')}</span>
                      {runOutput.totalCount > 0 && (
                        <span className="font-semibold tabular-nums">
                          Passed {runOutput.passedCount}/{runOutput.totalCount} · +{runOutput.earnedPoints}/{runOutput.maxPoints} pts
                        </span>
                      )}
                    </div>
                    {runOutput.text && (
                      <pre className="mt-1.5 whitespace-pre-wrap font-mono text-[11px] max-h-36 overflow-y-auto">
                        {runOutput.text}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Confirm Submit Modal */}
      {showSubmitModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => !submitting && setShowSubmitModal(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-lg font-bold text-[#111827] mb-2">Submit Mock Test?</h2>
            <p className="text-xs text-[#4B5563] mb-4">
              Once submitted, your answers are locked and your full scorecard & explanations will open.
            </p>
            <div className="space-y-2 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-3.5 text-xs mb-4 tabular-nums">
              {mcqs.length > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#4B5563]">MCQs answered</span>
                  <span className="font-bold text-[#111827]">{answeredCount}/{mcqs.length}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#4B5563]">Coding problems submitted</span>
                <span className="font-bold text-[#111827]">{attemptedCodingCount}/{codingList.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4B5563]">Time remaining</span>
                <span className="font-mono font-bold text-[#0F766E]">{formatClock(secondsLeft)}</span>
              </div>
            </div>
            {(isCodeSubmitting || isRunning) && (
              <p className="mb-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[11px] text-[#B45309]">
                A coding submission is still grading — wait a few seconds so its test cases count.
              </p>
            )}
            <div className="flex items-center gap-2 justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitModal(false)}
                className="rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#F1F3F6]"
              >
                Keep Working
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={performSubmit}
                className="rounded-lg bg-[#047857] px-4 py-2 text-xs font-semibold text-white hover:bg-[#065F46] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
