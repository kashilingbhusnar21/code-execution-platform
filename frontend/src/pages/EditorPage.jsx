import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import CodeEditor, { LANGUAGE_TEMPLATES } from '../components/CodeEditor';
import OutputConsole from '../components/OutputConsole';
import HistoryPanel from '../components/HistoryPanel';
import ProblemStatement from '../components/ProblemStatement';
import SubmissionResultPanel from '../components/SubmissionResultPanel';
import WorkspaceTimer from '../components/WorkspaceTimer';
import { getProblemStarterCode } from '../utils/starterCodeTemplates';
import { api } from '../services/api';

const STATUS_META = {
  ACCEPTED: { label: 'Accepted', tone: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' },
  SUCCESS: { label: 'Success', tone: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]' },
  WRONG_ANSWER: { label: 'Wrong Answer', tone: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  COMPILE_ERROR: { label: 'Compile Error', tone: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  COMPILATION_ERROR: { label: 'Compilation Error', tone: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  RUNTIME_ERROR: { label: 'Runtime Error', tone: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  TIME_LIMIT_EXCEEDED: { label: 'Time Limit Exceeded', tone: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' },
  TIMEOUT: { label: 'Timeout', tone: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]' },
  ERROR: { label: 'Error', tone: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]' },
  PENDING: { label: 'Pending', tone: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
  RUNNING: { label: 'Running', tone: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' },
};

const LANGUAGE_LABELS = {
  java: 'Java',
  python: 'Python',
  cpp: 'C++',
};

const getInitial = (value) => (value ? value.trim().charAt(0).toUpperCase() : 'U');

function EditorPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const problemId = searchParams.get('problemId');
  const isProblemsActive = location.pathname.startsWith('/problems');

  const [language, setLanguage] = useState('java');
  const [code, setCode] = useState(LANGUAGE_TEMPLATES.java);
  const [input, setInput] = useState('');
  const [stdout, setStdout] = useState('');
  const [stderr, setStderr] = useState('');
  const [status, setStatus] = useState(null);
  const [executionTime, setExecutionTime] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [selectedTestCaseIndex, setSelectedTestCaseIndex] = useState(0);
  const [user, setUser] = useState(() => api.getUser());
  const [streak, setStreak] = useState(0);
  const [showUserDropdown, setShowUserDropdown] = useState(false);

  // Problem-solving mode state
  const [problem, setProblem] = useState(null);
  const [isLoadingProblem, setIsLoadingProblem] = useState(Boolean(problemId));
  const [problemError, setProblemError] = useState(null);
  const [userCodeByLanguage, setUserCodeByLanguage] = useState({});
  const [activeLeftTab, setActiveLeftTab] = useState('description'); // 'description' | 'result' | 'history'
  const [activeConsoleTab, setActiveConsoleTab] = useState('output');
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(true);
  const [solvedSeconds, setSolvedSeconds] = useState(0);

  // Responsive split-pane state (40% problem statement, 60% editor)
  const [splitPercent, setSplitPercent] = useState(40);
  const [isDragging, setIsDragging] = useState(false);
  const [isLgScreen, setIsLgScreen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  // Vertically resizable editor and results panel state (60% editor, 40% console drawer)
  const [verticalSplitPercent, setVerticalSplitPercent] = useState(60);
  const [isVerticalDragging, setIsVerticalDragging] = useState(false);

  const historyRef = useRef(null);
  const timerRef = useRef(null);
  const userMenuRef = useRef(null);
  const splitContainerRef = useRef(null);
  const rightPaneRef = useRef(null);
  const activeVerdictCleanupsRef = useRef(new Set());
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      activeVerdictCleanupsRef.current.forEach((cancel) => cancel());
      activeVerdictCleanupsRef.current.clear();
    };
  }, []);

  // Window resize listener for responsive layout
  useEffect(() => {
    const handleResize = () => {
      setIsLgScreen(window.innerWidth >= 1024);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Draggable vertical divider mouse/touch handlers (horizontal resizing between Problem and Editor)
  const handleMouseDown = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleTouchStart = () => {
    setIsDragging(true);
  };

  useEffect(() => {
    if (!isDragging) return;

    const originalCursor = document.body.style.cursor;
    const originalUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (e) => {
      if (!splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const offsetX = e.clientX - rect.left;
      const totalWidth = rect.width;
      if (totalWidth <= 0) return;
      const newPercent = (offsetX / totalWidth) * 100;
      const clamped = Math.min(65, Math.max(25, newPercent));
      setSplitPercent(clamped);
    };

    const handleTouchMove = (e) => {
      if (!splitContainerRef.current || !e.touches || e.touches.length === 0) return;
      const touch = e.touches[0];
      const rect = splitContainerRef.current.getBoundingClientRect();
      const offsetX = touch.clientX - rect.left;
      const totalWidth = rect.width;
      if (totalWidth <= 0) return;
      const newPercent = (offsetX / totalWidth) * 100;
      const clamped = Math.min(65, Math.max(25, newPercent));
      setSplitPercent(clamped);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleMouseUp);
    return () => {
      document.body.style.cursor = originalCursor;
      document.body.style.userSelect = originalUserSelect;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleMouseUp);
    };
  }, [isDragging]);

  // Draggable horizontal divider mouse/touch handlers (vertical resizing between Editor and Console)
  const handleVerticalMouseDown = (e) => {
    e.preventDefault();
    if (isConsoleCollapsed) {
      setIsConsoleCollapsed(false);
    }
    setIsVerticalDragging(true);
  };

  const handleVerticalTouchStart = () => {
    if (isConsoleCollapsed) {
      setIsConsoleCollapsed(false);
    }
    setIsVerticalDragging(true);
  };

  useEffect(() => {
    if (!isVerticalDragging) return;

    const originalCursor = document.body.style.cursor;
    const originalUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'ns-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (e) => {
      if (!rightPaneRef.current) return;
      const rect = rightPaneRef.current.getBoundingClientRect();
      const totalHeight = rect.height;
      if (totalHeight <= 0) return;
      const offsetY = e.clientY - rect.top;
      const newPercent = (offsetY / totalHeight) * 100;
      // Sensible min-height bounds: between 22% and 78%
      const clamped = Math.min(78, Math.max(22, newPercent));
      setVerticalSplitPercent(clamped);
    };

    const handleTouchMove = (e) => {
      if (!rightPaneRef.current || !e.touches || e.touches.length === 0) return;
      const touch = e.touches[0];
      const rect = rightPaneRef.current.getBoundingClientRect();
      const totalHeight = rect.height;
      if (totalHeight <= 0) return;
      const offsetY = touch.clientY - rect.top;
      const newPercent = (offsetY / totalHeight) * 100;
      const clamped = Math.min(78, Math.max(22, newPercent));
      setVerticalSplitPercent(clamped);
    };

    const handleMouseUp = () => {
      setIsVerticalDragging(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleMouseUp);
    return () => {
      document.body.style.cursor = originalCursor;
      document.body.style.userSelect = originalUserSelect;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleMouseUp);
    };
  }, [isVerticalDragging, isConsoleCollapsed]);

  // Close user menu on outside click
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserDropdown(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, []);

  // Fetch streak / user info
  useEffect(() => {
    const fetchUserInfo = async () => {
      try {
        const userInfo = await api.getUserInfo();
        setStreak(userInfo.streakCount || 0);
      } catch (error) {
        console.error('Failed to fetch user info:', error);
      }
    };
    fetchUserInfo();
  }, []);

  // Fetch problem when problemId changes
  useEffect(() => {
    if (!problemId) {
      setProblem(null);
      setProblemError(null);
      setIsLoadingProblem(false);
      setUserCodeByLanguage({});
      setCode(LANGUAGE_TEMPLATES[language] || '');
      return;
    }

    let isMounted = true;
    const fetchProblemData = async () => {
      try {
        setIsLoadingProblem(true);
        setProblemError(null);
        const data = await api.getProblemById(problemId);
        if (!isMounted) return;

        setProblem(data);
        setUserCodeByLanguage({});
        setActiveLeftTab('description');
        setIsConsoleCollapsed(true);
        setSolvedSeconds(0);

        // Load starter code for current language
        const starter = getProblemStarterCode(data, language);
        setCode(starter);

        // Pre-fill input with first sample test case if available
        if (data.sampleTestCases && data.sampleTestCases.length > 0) {
          const firstSample = data.sampleTestCases[0];
          if (firstSample && firstSample.input) {
            setInput(firstSample.input);
          }
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Error fetching problem:', err);
        const errorMsg =
          err.response?.data?.message ||
          (typeof err.response?.data === 'string' && err.response.data) ||
          err.message ||
          'Failed to load problem';
        setProblemError(errorMsg);
        setProblem(null);
      } finally {
        if (isMounted) {
          setIsLoadingProblem(false);
        }
      }
    };

    fetchProblemData();

    return () => {
      isMounted = false;
    };
  }, [problemId]);

  const handleLanguageChange = (nextLang) => {
    if (nextLang === language) return;

    // Cache current code under current language
    const updatedCache = {
      ...userCodeByLanguage,
      [language]: code,
    };
    setUserCodeByLanguage(updatedCache);

    // Retrieve saved code or problem starter code or default template
    let nextCode = updatedCache[nextLang];
    if (nextCode === undefined || nextCode === null) {
      if (problem) {
        nextCode = getProblemStarterCode(problem, nextLang);
      } else {
        nextCode = LANGUAGE_TEMPLATES[nextLang] || '';
      }
      updatedCache[nextLang] = nextCode;
      setUserCodeByLanguage(updatedCache);
    }

    setLanguage(nextLang);
    setCode(nextCode);
  };

  const handleReset = () => {
    let resetCode = '';
    if (problem) {
      resetCode = getProblemStarterCode(problem, language);
    } else {
      resetCode = LANGUAGE_TEMPLATES[language] || '';
    }
    setCode(resetCode);
    setUserCodeByLanguage((prev) => ({
      ...prev,
      [language]: resetCode,
    }));
  };

  const handleLoadFromHistory = ({ code: loadedCode, language: loadedLanguage }) => {
    const nextLang = loadedLanguage ? String(loadedLanguage).toLowerCase() : language;
    if (loadedLanguage) {
      setLanguage(nextLang);
    }
    if (typeof loadedCode === 'string') {
      setCode(loadedCode);
      setUserCodeByLanguage((prev) => ({
        ...prev,
        [nextLang]: loadedCode,
      }));
    }
  };

  const detectStatus = (text) => {
    if (!text) return 'SUCCESS';
    if (text.includes('Compilation Error')) return 'COMPILATION_ERROR';
    if (text.toLowerCase().includes('timeout')) return 'TIMEOUT';
    if (text.includes('Exception') || text.includes('Error:') || text.includes('Traceback')) {
      return 'RUNTIME_ERROR';
    }
    return 'SUCCESS';
  };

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

  const subscribeToVerdict = (submissionId, onFinalResult, onFailure) => {
    let settled = false;
    let fallbackInterval = null;
    const eventSource = api.streamSubmissionStatus(submissionId);

    const cleanup = () => {
      clearTimeout(timeoutId);
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
        fallbackInterval = null;
      }
      eventSource.close();
      activeVerdictCleanupsRef.current.delete(cancelSubscription);
    };

    const cancelSubscription = () => {
      if (settled) return;
      settled = true;
      cleanup();
    };

    const timeoutId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      if (isMountedRef.current) {
        onFailure(new Error('Execution timed out after 60 seconds.'));
      }
    }, 60000);

    activeVerdictCleanupsRef.current.add(cancelSubscription);

    const finish = (rawResult) => {
      if (settled) return;
      const normalized = {
        ...rawResult,
        errorDetails: rawResult.errorDetails ?? rawResult.errorMessage,
        executionTime: rawResult.executionTime ?? rawResult.executionTimeMs,
      };
      if (!TERMINAL_STATUSES.has(normalized.status)) {
        return; // Ignore non-terminal or stale events
      }
      settled = true;
      cleanup();
      if (isMountedRef.current) {
        onFinalResult(normalized);
      }
    };

    eventSource.addEventListener('verdict', (event) => {
      try {
        const data = JSON.parse(event.data);
        finish(data);
      } catch (parseErr) {
        console.error('Failed to parse SSE verdict payload:', parseErr);
      }
    });

    eventSource.onerror = () => {
      if (settled) return;
      // If EventSource closed permanently (e.g., server restart/network drop), fall back to status check
      if (eventSource.readyState === EventSource.CLOSED && !fallbackInterval) {
        fallbackInterval = setInterval(async () => {
          try {
            const statusResult = await api.getSubmissionStatus(submissionId);
            if (statusResult.status !== 'PENDING' && statusResult.status !== 'RUNNING') {
              finish(statusResult);
            }
          } catch (err) {
            if (!settled) {
              settled = true;
              cleanup();
              if (isMountedRef.current) {
                onFailure(err);
              }
            }
          }
        }, 2000);
      }
    };
  };

  const applyResult = (result) => {
    if (typeof result === 'string') {
      const detected = detectStatus(result);
      const isOk = detected === 'SUCCESS' || detected === 'ACCEPTED';
      setStatus(detected);
      setStdout(isOk ? result : '');
      setStderr(isOk ? '' : result);
      return;
    }

    const nextStatus = result.status || detectStatus(result.output || '');
    const isOk = nextStatus === 'SUCCESS' || nextStatus === 'ACCEPTED';
    const resolvedStdout = result.stdout ?? (isOk ? (result.output || '') : '');
    const resolvedStderr = result.stderr ?? (isOk ? '' : (result.output || ''));

    setStatus(nextStatus);
    setStdout(resolvedStdout);
    setStderr(resolvedStderr);
    setExecutionTime(result.executionTimeMs ?? result.executionTime ?? null);
  };

  const handleRun = async () => {
    setIsRunning(true);
    setStdout('');
    setStderr('');
    setStatus('PENDING');
    setExecutionTime(null);
    setIsConsoleCollapsed(false);
    setActiveConsoleTab('output'); // Switch to output tab when running

    try {
      const result = await api.runCode(code, language, input, problemId);

      // Stream verdict via SSE (with fallback polling only if SSE connection closes)
      if (result.submissionId) {
        subscribeToVerdict(
          result.submissionId,
          async (statusResult) => {
            applyResult(statusResult);
            setIsRunning(false);
            historyRef.current?.refresh?.();
            try {
              const userInfo = await api.getUserInfo();
              if (isMountedRef.current) {
                setStreak(userInfo.streakCount || 0);
              }
            } catch (e) {
              console.error('Failed to update streak after run:', e);
            }
          },
          (error) => {
            const message = error.response?.data?.message || error.message || 'Execution timed out';
            setStdout('');
            setStderr(message);
            setStatus(message.includes('timed out') ? 'TIMEOUT' : 'ERROR');
            setExecutionTime(0);
            setIsRunning(false);
          }
        );
      } else {
        // Fallback for synchronous execution
        applyResult(result);
        setIsRunning(false);
        historyRef.current?.refresh?.();
      }
    } catch (error) {
      const data = error.response?.data;
      if (data && typeof data === 'object') {
        applyResult(data);
      } else {
        const message =
          (typeof data === 'string' && data) ||
          error.message ||
          'An error occurred while running the code';
        setStdout('');
        setStderr(message);
        setStatus('ERROR');
        setExecutionTime(0);
      }
      setIsRunning(false);
    }
  };

  const handleSubmit = async () => {
    if (!problemId) return;

    setIsSubmitting(true);
    setSubmissionResult(null);
    setSelectedTestCaseIndex(0);
    setSolvedSeconds(0);
    setActiveLeftTab('result');

    try {
      const result = await api.submitCode(code, language, problemId);

      // Stream verdict via SSE (with fallback polling only if SSE connection closes)
      if (result.submissionId) {
        subscribeToVerdict(
          result.submissionId,
          async (statusResult) => {
            setSubmissionResult(statusResult);
            setIsSubmitting(false);

            // Auto-select first failing test case if any
            if (statusResult.testCaseResults && statusResult.testCaseResults.length > 0) {
              const firstFailed = statusResult.testCaseResults.findIndex(
                (tc) => tc.status !== 'PASSED'
              );
              setSelectedTestCaseIndex(firstFailed >= 0 ? firstFailed : 0);
            }

            historyRef.current?.refresh?.();

            // Refresh user info & auto-pause timer if accepted
            if (statusResult.status === 'ACCEPTED') {
              const elapsed = timerRef.current?.pauseAndGetElapsed?.() || 0;
              if (elapsed > 0) setSolvedSeconds(elapsed);
              try {
                const userInfo = await api.getUserInfo();
                setStreak(userInfo.streakCount || 0);
              } catch (e) {
                console.error('Failed to update streak after submission:', e);
              }
            }
          },
          (error) => {
            setIsSubmitting(false);
            const message = error.response?.data?.message || error.message || 'Error checking submission status';
            setSubmissionResult({
              status: message.includes('timed out') ? 'TIME_LIMIT_EXCEEDED' : 'ERROR',
              errorDetails: message,
            });
          }
        );
      } else {
        // Fallback for synchronous execution
        setSubmissionResult(result);
        setIsSubmitting(false);
        if (result.testCaseResults && result.testCaseResults.length > 0) {
          const firstFailed = result.testCaseResults.findIndex((tc) => tc.status !== 'PASSED');
          setSelectedTestCaseIndex(firstFailed >= 0 ? firstFailed : 0);
        }
        historyRef.current?.refresh?.();
        if (result.status === 'ACCEPTED') {
          const elapsed = timerRef.current?.pauseAndGetElapsed?.() || 0;
          if (elapsed > 0) setSolvedSeconds(elapsed);
          try {
            const userInfo = await api.getUserInfo();
            setStreak(userInfo.streakCount || 0);
          } catch (e) {
            console.error('Failed to update streak:', e);
          }
        }
      }
    } catch (error) {
      setIsSubmitting(false);
      const data = error.response?.data;
      const message =
        (typeof data === 'object' && (data.message || data.errorDetails)) ||
        (typeof data === 'string' && data) ||
        error.message ||
        'An error occurred while submitting the code';
      setSubmissionResult({
        status: 'ERROR',
        errorDetails: message,
      });
    }
  };

  const handleLogout = () => {
    api.logout();
    setUser(null);
    setShowUserDropdown(false);
    historyRef.current?.clearHistory?.();
    navigate('/login', { replace: true });
  };

  const meta = STATUS_META[status] || null;
  const isProblemMode = Boolean(problemId);

  return (
    <div className="ca-light min-h-screen lg:h-screen lg:overflow-hidden bg-[#F6F7F9] text-[#111827]">
      <div className={`relative flex min-h-screen lg:h-full flex-col ${(isDragging || isVerticalDragging) ? 'select-none' : ''}`}>
        <header className="sticky top-0 z-30 shrink-0 border-b border-[#E4E7EC] bg-white">
          <div className="mx-auto flex h-12 w-full max-w-[1600px] items-center justify-between gap-2 px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <Link
                to="/home"
                aria-label="CodeArena Home"
                title="CodeArena Home"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F766E] text-white transition-colors hover:bg-[#0D645E]"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3">
                  <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </Link>

              <Link
                to="/problems"
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-2.5 py-1 text-xs font-semibold text-[#374151] transition-colors hover:border-[#CBD2DC] hover:bg-[#F1F3F6] hover:text-[#111827] whitespace-nowrap"
                title="Back to Problems"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M17 10a.75.75 0 01-.75.75H5.612l4.158 3.96a.75.75 0 11-1.04 1.08l-5.5-5.25a.75.75 0 010-1.08l5.5-5.25a.75.75 0 111.04 1.08L5.612 9.25H16.25A.75.75 0 0117 10z" clipRule="evenodd" />
                </svg>
                <span>Problems</span>
              </Link>

              {isProblemMode && problem ? (
                <div className="hidden min-w-0 items-center gap-2 sm:flex">
                  <span className="h-4 w-px shrink-0 bg-[#E4E7EC]" />
                  <span className="truncate text-xs font-semibold tabular-nums text-[#111827]">
                    {problem.id}. {problem.title}
                  </span>
                </div>
              ) : (
                <span className="hidden text-xs font-semibold text-[#4338CA] sm:inline-flex items-center rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-0.5">
                  Code Playground
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {isProblemMode && <WorkspaceTimer ref={timerRef} problemId={problemId} />}
              {streak > 0 && (
                <div
                  className="hidden items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#B45309] md:flex whitespace-nowrap"
                  title="Daily solving streak"
                >
                  <span>🔥</span>
                  <span>{streak}d</span>
                </div>
              )}

              {user ? (
                <div className="flex items-center gap-1.5">
                  <span
                    className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#0F766E] text-xs font-bold text-white sm:flex"
                    title={user?.username || 'Developer'}
                  >
                    {getInitial(user?.username || user?.email)}
                  </span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="shrink-0 whitespace-nowrap rounded-lg border border-[#CBD2DC] bg-white px-2.5 py-1 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="shrink-0 whitespace-nowrap rounded-lg bg-[#0F766E] px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#0D645E]"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="relative mx-auto flex w-full max-w-[1600px] flex-1 min-h-0 flex-col gap-2.5 p-2.5 sm:p-3 lg:overflow-hidden">
          {isProblemMode ? (
            /* LeetCode-style split-pane workspace */
            <div
              ref={splitContainerRef}
              className={`flex min-h-0 flex-1 flex-col gap-2.5 lg:flex-row lg:gap-0 ${
                isDragging ? 'select-none' : ''
              }`}
            >
              {/* Left Pane: Tabbed Description | Result | Submissions */}
              <section
                className="flex min-h-[340px] max-h-[65vh] min-w-0 flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm lg:max-h-none lg:min-h-0"
                style={{
                  width: isLgScreen ? `${splitPercent}%` : '100%',
                  flexBasis: isLgScreen ? `${splitPercent}%` : 'auto',
                }}
              >
                {/* Left Pane Tabs */}
                <div className="flex shrink-0 items-center gap-1 border-b border-[#E4E7EC] bg-[#F8FAFC] px-2.5 py-1.5 overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setActiveLeftTab('description')}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeLeftTab === 'description'
                        ? 'bg-white text-[#0F766E] border border-[#99F6E4] shadow-sm'
                        : 'border border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                    }`}
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" clipRule="evenodd" />
                    </svg>
                    <span>Description</span>
                  </button>

                  {(isSubmitting || submissionResult || activeLeftTab === 'result') && (
                    <button
                      type="button"
                      onClick={() => setActiveLeftTab('result')}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                        activeLeftTab === 'result'
                          ? 'bg-white text-[#0F766E] border border-[#99F6E4] shadow-sm'
                          : 'border border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                      }`}
                    >
                      {isSubmitting ? (
                        <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#047857] border-t-transparent" />
                      ) : submissionResult?.status ? (
                        <span
                          className={`h-2 w-2 rounded-full ${
                            submissionResult.status === 'ACCEPTED' ? 'bg-[#047857]' : 'bg-[#DC2626]'
                          }`}
                        />
                      ) : null}
                      <span>Result</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setActiveLeftTab('history')}
                    className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                      activeLeftTab === 'history'
                        ? 'bg-white text-[#0F766E] border border-[#99F6E4] shadow-sm'
                        : 'border border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                    }`}
                  >
                    <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                    </svg>
                    <span>Submissions</span>
                  </button>
                </div>

                {/* Left Pane Body */}
                <div className="min-h-0 flex-1 overflow-hidden">
                  {activeLeftTab === 'description' && (
                    <ProblemStatement
                      problem={problem}
                      isLoading={isLoadingProblem}
                      error={problemError}
                      hideHeader={true}
                      onUseInput={(val) => {
                        setInput(val);
                        setActiveConsoleTab('input');
                        setIsConsoleCollapsed(false);
                      }}
                    />
                  )}

                  {activeLeftTab === 'result' && (
                    <SubmissionResultPanel
                      isSubmitting={isSubmitting}
                      submissionResult={submissionResult}
                      selectedTestCaseIndex={selectedTestCaseIndex}
                      setSelectedTestCaseIndex={setSelectedTestCaseIndex}
                      language={language}
                      solvedSeconds={solvedSeconds}
                      onBackToDescription={() => setActiveLeftTab('description')}
                    />
                  )}

                  {activeLeftTab === 'history' && (
                    <div className="h-full overflow-hidden">
                      <HistoryPanel ref={historyRef} onLoadCode={handleLoadFromHistory} problemId={problemId} />
                    </div>
                  )}
                </div>
              </section>

              {/* Draggable Vertical Divider */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize problem statement and editor panels"
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                className={`hidden lg:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center select-none group z-10 transition-colors ${
                  isDragging ? 'bg-[#0F766E]/10' : 'hover:bg-[#0F766E]/5'
                }`}
                title="Drag to resize panels"
              >
                <div
                  className={`h-12 w-1 rounded-full transition-colors ${
                    isDragging ? 'bg-[#0F766E]' : 'bg-[#CBD2DC] group-hover:bg-[#0F766E]'
                  }`}
                />
              </div>

              {/* Right Pane: Full-height Monaco Editor + Slim Bottom Bar / Collapsible Output */}
              <section
                ref={rightPaneRef}
                className={`flex min-h-0 min-w-0 flex-1 flex-col gap-0 overflow-hidden ${
                  isVerticalDragging ? 'select-none' : ''
                }`}
                style={{
                  width: isLgScreen ? `${100 - splitPercent}%` : '100%',
                  flexBasis: isLgScreen ? `${100 - splitPercent}%` : 'auto',
                }}
              >
                {/* Monaco Editor: takes nearly full right pane while console is collapsed */}
                <div
                  className={`min-h-[380px] lg:min-h-[160px] overflow-hidden ${
                    (isDragging || isVerticalDragging) ? 'pointer-events-none select-none' : ''
                  }`}
                  style={
                    isLgScreen
                      ? {
                          height: isConsoleCollapsed ? 'calc(100% - 54px)' : `${verticalSplitPercent}%`,
                        }
                      : { height: '420px' }
                  }
                >
                  <CodeEditor
                    code={code}
                    setCode={setCode}
                    language={language}
                    setLanguage={handleLanguageChange}
                    input={input}
                    setInput={setInput}
                    onRun={handleRun}
                    isRunning={isRunning}
                    onSubmit={handleSubmit}
                    isSubmitting={isSubmitting}
                    statusMeta={meta}
                    languageLabel={LANGUAGE_LABELS[language] || language}
                    onReset={handleReset}
                    isProblemMode={true}
                    hideInput={true}
                    compactHeader={true}
                    hideActionsBar={true}
                  />
                </div>

                {/* Draggable Horizontal Divider */}
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Resize editor and console panels"
                  onMouseDown={handleVerticalMouseDown}
                  onTouchStart={handleVerticalTouchStart}
                  style={{ cursor: 'ns-resize' }}
                  className={`my-0.5 hidden lg:flex h-2 w-full shrink-0 cursor-ns-resize items-center justify-center select-none group z-10 transition-colors ${
                    isVerticalDragging ? 'bg-[#0F766E]/10' : 'hover:bg-[#0F766E]/5'
                  }`}
                  title="Drag up or down to resize editor and console"
                >
                  <div
                    className={`h-1 w-12 rounded-full transition-colors ${
                      isVerticalDragging ? 'bg-[#0F766E]' : 'bg-[#CBD2DC] group-hover:bg-[#0F766E]'
                    }`}
                  />
                </div>

                {/* Slim Bottom Bar + Expandable Testcase/Output Drawer */}
                <div
                  className={`mt-1.5 lg:mt-0 flex flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm ${
                    isConsoleCollapsed ? 'shrink-0' : 'flex-1 min-h-[180px] lg:min-h-[120px]'
                  }`}
                >
                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-[#E4E7EC] bg-[#F8FAFC] px-2.5 py-1.5 sm:px-3"
                    style={{ borderBottomWidth: isConsoleCollapsed ? 0 : 1 }}
                  >
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (activeConsoleTab === 'input' && !isConsoleCollapsed) {
                            setIsConsoleCollapsed(true);
                          } else {
                            setActiveConsoleTab('input');
                            setIsConsoleCollapsed(false);
                          }
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'input' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <span>Testcase</span>
                        {input && <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (activeConsoleTab === 'output' && !isConsoleCollapsed) {
                            setIsConsoleCollapsed(true);
                          } else {
                            setActiveConsoleTab('output');
                            setIsConsoleCollapsed(false);
                          }
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'output' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'border border-transparent text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <span>Run Output</span>
                        {isRunning && (
                          <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-[#0F766E] border-t-transparent" />
                        )}
                        {!isRunning && status && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              status === 'SUCCESS' || status === 'ACCEPTED' ? 'bg-[#047857]' : 'bg-[#DC2626]'
                            }`}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                        className="ml-0.5 rounded-md p-1 text-[#6B7280] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
                        aria-label={isConsoleCollapsed ? 'Expand console' : 'Collapse console'}
                        title={isConsoleCollapsed ? 'Expand console' : 'Collapse console'}
                      >
                        <svg
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isConsoleCollapsed ? '' : 'rotate-180'
                          }`}
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>

                    {/* Slim Run + Submit actions */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleRun}
                        disabled={isRunning || isSubmitting}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3.5 py-1 text-xs font-semibold text-[#0F766E] transition-colors hover:bg-[#CCFBF1]/70 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isRunning ? (
                          <>
                            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <span>Running...</span>
                          </>
                        ) : (
                          <>
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor">
                              <path d="M8 5v14l11-7z" />
                            </svg>
                            <span>Run</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={isRunning || isSubmitting}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#047857] px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#065F46] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isSubmitting ? (
                          <>
                            <svg className="h-3 w-3 animate-spin" viewBox="0 0 24 24" fill="none">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                            </svg>
                            <span>Submitting...</span>
                          </>
                        ) : (
                          <>
                            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                              <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            <span>Submit</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {!isConsoleCollapsed && (
                    <div className="flex-1 min-h-0 overflow-hidden">
                      {activeConsoleTab === 'input' && (
                        <div className="flex h-full flex-col bg-white p-3">
                          <div className="mb-1.5 flex items-center justify-between text-xs text-[#6B7280] shrink-0">
                            <span>Custom stdin input:</span>
                            <div className="flex items-center gap-2">
                              {problem?.sampleTestCases?.[0]?.input && (
                                <button
                                  type="button"
                                  onClick={() => setInput(problem.sampleTestCases[0].input)}
                                  className="text-xs font-medium text-[#0F766E] hover:text-[#0D645E] underline"
                                >
                                  Reset to Sample 1
                                </button>
                              )}
                              <span className="rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[11px] tabular-nums text-[#4B5563]">
                                {input ? `${input.length} chars` : 'Empty'}
                              </span>
                            </div>
                          </div>
                          <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            className="flex-1 min-h-[100px] resize-none overflow-y-auto rounded-lg border border-[#CBD2DC] bg-[#F8FAFC] p-2.5 font-mono text-sm text-[#111827] outline-none focus:border-[#0F766E] focus:bg-white placeholder:text-[#9CA3AF]"
                            placeholder="e.g. nums = [3,2,4]\ntarget = 6"
                            spellCheck="false"
                            disabled={isRunning}
                          />
                        </div>
                      )}

                      {activeConsoleTab === 'output' && (
                        <div className="flex h-full min-h-0 flex-col overflow-hidden">
                          <OutputConsole
                            stdout={stdout}
                            stderr={stderr}
                            status={status}
                            executionTime={executionTime}
                            isRunning={isRunning}
                            hideHeader={true}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            /* Standalone playground layout when no problemId is present */
            <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
              <section className="min-h-[420px] min-w-0 lg:min-h-0 lg:flex-[2.1]">
                <CodeEditor
                  code={code}
                  setCode={setCode}
                  language={language}
                  setLanguage={handleLanguageChange}
                  input={input}
                  setInput={setInput}
                  onRun={handleRun}
                  isRunning={isRunning}
                  statusMeta={meta}
                  languageLabel={LANGUAGE_LABELS[language] || language}
                  onReset={handleReset}
                  isProblemMode={false}
                />
              </section>

              <aside className="flex min-h-0 min-w-0 flex-col gap-3 lg:flex-[1]">
                <div className="min-h-[200px] lg:min-h-0 lg:flex-[0.9]">
                  <OutputConsole
                    stdout={stdout}
                    stderr={stderr}
                    status={status}
                    executionTime={executionTime}
                    isRunning={isRunning}
                  />
                </div>
                <div className="min-h-[220px] lg:min-h-0 lg:flex-1">
                  <HistoryPanel ref={historyRef} onLoadCode={handleLoadFromHistory} problemId={null} />
                </div>
              </aside>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default EditorPage;
