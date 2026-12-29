import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link, useSearchParams, useLocation } from 'react-router-dom';
import CodeEditor, { LANGUAGE_TEMPLATES } from '../components/CodeEditor';
import OutputConsole from '../components/OutputConsole';
import HistoryPanel from '../components/HistoryPanel';
import ProblemStatement from '../components/ProblemStatement';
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
  const [activeConsoleTab, setActiveConsoleTab] = useState('output');
  const [isConsoleCollapsed, setIsConsoleCollapsed] = useState(false);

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
    setIsConsoleCollapsed(false);
    setActiveConsoleTab('evaluation');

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

            // Refresh user info if accepted to update streak
            if (statusResult.status === 'ACCEPTED') {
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
    <div className="ca-light h-screen overflow-hidden bg-[#F6F7F9] text-[#111827]">
      <div className={`relative flex h-full flex-col ${(isDragging || isVerticalDragging) ? 'select-none' : ''}`}>
        <header className="sticky top-0 z-30 border-b border-[#E4E7EC] bg-white">
          <div className="mx-auto flex h-14 w-full max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-5">
              <Link to="/home" className="flex items-center gap-2.5 group">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white transition-colors group-hover:bg-[#0D645E]">
                  <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M16 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M8 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-bold tracking-tight text-[#111827]">
                    CodeArena
                  </span>
                  <span className="hidden sm:inline-flex rounded-full border border-[#99F6E4] bg-[#F0FDFA] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#0F766E]">
                    DSA Platform
                  </span>
                </div>
              </Link>

              {/* Primary Navigation */}
              <nav className="flex items-center gap-1 border-l border-[#E4E7EC] pl-4 sm:pl-5">
                <Link
                  to="/home"
                  className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]"
                  title="Dashboard"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span>Dashboard</span>
                </Link>

                <Link
                  to="/problems"
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isProblemsActive
                      ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                      : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                  }`}
                  title="Browse DSA Problems"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="16 18 22 12 16 6" />
                    <polyline points="8 6 2 12 8 18" />
                  </svg>
                  <span>DSA Library</span>
                </Link>

                <Link
                  to="/editor"
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    !isProblemsActive
                      ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                      : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                  }`}
                  title="Code Editor"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <line x1="8" y1="21" x2="16" y2="21" />
                    <line x1="12" y1="17" x2="12" y2="21" />
                  </svg>
                  <span>Code Editor</span>
                </Link>
              </nav>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-0.5 rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] p-0.5">
                {['java', 'python', 'cpp'].map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => handleLanguageChange(lang)}
                    disabled={isRunning || isSubmitting}
                    className={`px-3 py-1 text-xs font-semibold transition-colors rounded-md ${
                      language === lang
                        ? 'bg-[#0F766E] text-white shadow-sm'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {LANGUAGE_LABELS[lang] || lang}
                  </button>
                ))}
              </div>

              <div className="hidden items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-xs font-semibold tabular-nums text-[#B45309] md:flex">
                <span>🔥</span>
                <span>{streak} day streak</span>
              </div>

              <div className="hidden items-center gap-1.5 rounded-full border border-[#E4E7EC] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#4B5563] md:flex">
                <span className={`h-2 w-2 rounded-full ${isRunning ? 'bg-[#1D4ED8] animate-pulse' : 'bg-[#047857]'}`} />
                {isRunning ? 'Running' : 'Ready'}
              </div>

              {/* User profile & Sign Out */}
              {user ? (
                <div className="flex items-center gap-2.5 border-l border-[#E4E7EC] pl-2.5">
                  <div className="hidden sm:flex flex-col text-right">
                    <span className="text-xs font-semibold text-[#111827] leading-none">{user?.username || 'Developer'}</span>
                    <span className="text-[11px] text-[#6B7280] truncate max-w-[130px] mt-1 leading-none">{user?.email}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="rounded-lg border border-[#CBD2DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4B5563] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  className="rounded-lg bg-[#0F766E] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </header>

        <main className="relative mx-auto flex w-full max-w-[1600px] flex-1 min-h-0 flex-col gap-3 overflow-hidden p-3 sm:p-4">
          {isProblemMode ? (
            /* Split-pane layout with draggable divider when problemId is present */
            <div
              ref={splitContainerRef}
              className={`flex min-h-0 flex-1 flex-col gap-3 lg:flex-row lg:gap-0 ${
                isDragging ? 'select-none' : ''
              }`}
            >
              {/* Left Pane: Problem Statement (~40% on wide screens, scrollable) */}
              <section
                className="flex min-h-0 min-w-0 flex-col overflow-hidden"
                style={{
                  width: isLgScreen ? `${splitPercent}%` : '100%',
                  flexBasis: isLgScreen ? `${splitPercent}%` : 'auto',
                }}
              >
                <ProblemStatement
                  problem={problem}
                  isLoading={isLoadingProblem}
                  error={problemError}
                  onUseInput={(val) => {
                    setInput(val);
                    setActiveConsoleTab('input');
                    setIsConsoleCollapsed(false);
                  }}
                />
              </section>

              {/* Draggable Vertical Divider between Problem and Editor */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize problem statement and editor panels"
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                className={`hidden lg:flex w-3 shrink-0 cursor-col-resize items-center justify-center select-none group z-10 transition-colors ${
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

              {/* Right Pane: Code Editor + Bottom Console (~60% on wide screens) */}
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
                {/* Monaco Editor: occupies the dynamic vertical height */}
                <div
                  className={`overflow-hidden ${
                    (isDragging || isVerticalDragging) ? 'pointer-events-none select-none' : ''
                  }`}
                  style={{
                    height: isConsoleCollapsed ? 'calc(100% - 46px)' : `${verticalSplitPercent}%`,
                    minHeight: '140px',
                  }}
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
                  />
                </div>

                {/* Draggable Horizontal Divider between Editor and Console Drawer */}
                <div
                  role="separator"
                  aria-orientation="horizontal"
                  aria-label="Resize editor and console panels"
                  onMouseDown={handleVerticalMouseDown}
                  onTouchStart={handleVerticalTouchStart}
                  style={{ cursor: 'ns-resize' }}
                  className={`my-0.5 flex h-2.5 w-full shrink-0 cursor-ns-resize items-center justify-center select-none group z-10 transition-colors ${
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

                {/* Bottom Console Drawer: Testcase (stdin), Result, History */}
                <div
                  className={`flex flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm ${
                    isConsoleCollapsed ? 'shrink-0' : 'flex-1 min-h-[120px]'
                  }`}
                >
                  <div className="flex shrink-0 items-center justify-between border-b border-[#E4E7EC] bg-[#F8FAFC] px-3 py-1.5 sm:px-4">
                    <div className="flex items-center gap-1 overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveConsoleTab('input');
                          setIsConsoleCollapsed(false);
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'input' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M3 4.5A1.5 1.5 0 014.5 3h11A1.5 1.5 0 0117 4.5v11a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 013 15.5v-11zm3.75 3a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5zm0 3a.75.75 0 000 1.5h6.5a.75.75 0 000-1.5h-6.5z" clipRule="evenodd" />
                        </svg>
                        <span>Testcase (stdin)</span>
                        {input && <span className="h-1.5 w-1.5 rounded-full bg-[#0F766E]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveConsoleTab('output');
                          setIsConsoleCollapsed(false);
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'output' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M2 4.25A2.25 2.25 0 014.25 2h11.5A2.25 2.25 0 0118 4.25v11.5A2.25 2.25 0 0115.75 18H4.25A2.25 2.25 0 012 15.75V4.25zm4.03 6.28a.75.75 0 00-1.06-1.06L3.44 11l1.53 1.53a.75.75 0 001.06-1.06L5.06 11l.97-.47zm3.72 1.47a.75.75 0 000 1.5h4.5a.75.75 0 000-1.5h-4.5z" clipRule="evenodd" />
                        </svg>
                        <span>Result / Console</span>
                        {status && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              status === 'SUCCESS' || status === 'ACCEPTED' ? 'bg-[#047857]' : 'bg-[#DC2626]'
                            }`}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveConsoleTab('evaluation');
                          setIsConsoleCollapsed(false);
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'evaluation' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                        </svg>
                        <span>Submit Result</span>
                        {isSubmitting && (
                          <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#047857] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#047857]"></span>
                          </span>
                        )}
                        {!isSubmitting && submissionResult?.status && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              submissionResult.status === 'ACCEPTED' ? 'bg-[#047857]' : 'bg-[#DC2626]'
                            }`}
                          />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveConsoleTab('history');
                          setIsConsoleCollapsed(false);
                        }}
                        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                          activeConsoleTab === 'history' && !isConsoleCollapsed
                            ? 'border border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                            : 'text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827]'
                        }`}
                      >
                        <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                        </svg>
                        <span>Submissions</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {activeConsoleTab === 'output' && executionTime !== null && !isConsoleCollapsed && (
                        <span className="hidden sm:inline-block rounded-md border border-[#E4E7EC] bg-white px-2 py-0.5 text-[11px] font-mono tabular-nums text-[#4B5563]">
                          {executionTime} ms
                        </span>
                      )}
                      {activeConsoleTab === 'evaluation' && submissionResult?.executionTimeMs !== undefined && submissionResult?.executionTimeMs !== null && !isConsoleCollapsed && (
                        <span className="hidden sm:inline-block rounded-md border border-[#E4E7EC] bg-white px-2 py-0.5 text-[11px] font-mono tabular-nums text-[#4B5563]">
                          {submissionResult.executionTimeMs} ms
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsConsoleCollapsed(!isConsoleCollapsed)}
                        className="flex items-center gap-1 rounded-lg border border-[#CBD2DC] bg-white px-2.5 py-1 text-xs text-[#4B5563] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
                        title={isConsoleCollapsed ? 'Expand console drawer' : 'Collapse console drawer'}
                      >
                        <span>{isConsoleCollapsed ? 'Expand' : 'Collapse'}</span>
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
                  </div>

                  {!isConsoleCollapsed && (
                    <div className="flex-1 min-h-0 overflow-hidden">
                      {activeConsoleTab === 'input' && (
                        <div className="flex h-full flex-col bg-white p-3 sm:p-4">
                          <div className="mb-2 flex items-center justify-between text-xs text-[#6B7280] shrink-0">
                            <span>Custom standard input for execution:</span>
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
                            className="flex-1 resize-none overflow-y-auto rounded-lg border border-[#CBD2DC] bg-[#F8FAFC] p-3 font-mono text-sm text-[#111827] outline-none focus:border-[#0F766E] focus:bg-white placeholder:text-[#9CA3AF]"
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
                          />
                        </div>
                      )}

                      {activeConsoleTab === 'evaluation' && (
                        <div className="h-full overflow-y-auto bg-white p-3 sm:p-4 text-xs">
                          {isSubmitting ? (
                            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                              <div className="relative flex h-9 w-9 items-center justify-center">
                                <div className="absolute h-9 w-9 animate-ping rounded-full bg-[#047857]/15" />
                                <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#047857] border-t-transparent" />
                              </div>
                              <div>
                                <div className="text-sm font-semibold text-[#111827]">
                                  Evaluating Test Cases...
                                </div>
                                <div className="mt-1 text-xs text-[#6B7280]">
                                  Executing in isolated sandbox against all test cases.
                                </div>
                              </div>
                            </div>
                          ) : !submissionResult ? (
                            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-[#6B7280]">
                              <svg className="h-8 w-8 text-[#CBD2DC]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                              <div className="text-sm font-medium text-[#111827]">No Submission Evaluated</div>
                              <div className="text-xs text-[#6B7280]">
                                Click <span className="font-semibold text-[#047857]">Submit</span> to evaluate your code against all test cases.
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col gap-3">
                              {/* Verdict Banner */}
                              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-3">
                                <div className="flex items-center gap-3">
                                  {submissionResult.status === 'ACCEPTED' ? (
                                    <div className="flex items-center gap-2 text-[#047857]">
                                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] text-[#047857]">
                                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
                                        </svg>
                                      </div>
                                      <div>
                                        <div className="text-base font-bold text-[#047857]">Accepted</div>
                                        <div className="text-xs text-[#6B7280]">All test cases passed</div>
                                      </div>
                                    </div>
                                  ) : submissionResult.status === 'WRONG_ANSWER' ? (
                                    <div className="flex items-center gap-2 text-[#B91C1C]">
                                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]">
                                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                        </svg>
                                      </div>
                                      <div>
                                        <div className="text-base font-bold text-[#B91C1C]">Wrong Answer</div>
                                        <div className="text-xs text-[#6B7280]">Output did not match expected output</div>
                                      </div>
                                    </div>
                                  ) : submissionResult.status === 'COMPILE_ERROR' || submissionResult.status === 'COMPILATION_ERROR' ? (
                                    <div className="flex items-center gap-2 text-[#B91C1C]">
                                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C]">
                                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                        </svg>
                                      </div>
                                      <div>
                                        <div className="text-base font-bold text-[#B91C1C]">Compile Error</div>
                                        <div className="text-xs text-[#6B7280]">Failed to compile solution</div>
                                      </div>
                                    </div>
                                  ) : submissionResult.status === 'TIME_LIMIT_EXCEEDED' || submissionResult.status === 'TIMEOUT' ? (
                                    <div className="flex items-center gap-2 text-[#B45309]">
                                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309]">
                                        <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z" clipRule="evenodd" />
                                        </svg>
                                      </div>
                                      <div>
                                        <div className="text-base font-bold text-[#B45309]">Time Limit Exceeded</div>
                                        <div className="text-xs text-[#6B7280]">Execution exceeded time limit</div>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 text-[#B91C1C]">
                                      <div className="text-base font-bold text-[#B91C1C]">
                                        {submissionResult.status?.replace(/_/g, ' ') || 'Evaluation Failed'}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 tabular-nums">
                                  {submissionResult.totalCount !== undefined && submissionResult.totalCount !== null && (
                                    <div className="rounded-lg border border-[#E4E7EC] bg-white px-2.5 py-1 text-xs">
                                      <span className="text-[#6B7280]">Passed: </span>
                                      <span className={`font-semibold ${submissionResult.passedCount === submissionResult.totalCount ? 'text-[#047857]' : 'text-[#111827]'}`}>
                                        {submissionResult.passedCount ?? 0} / {submissionResult.totalCount}
                                      </span>
                                    </div>
                                  )}
                                  {submissionResult.executionTimeMs !== undefined && submissionResult.executionTimeMs !== null && (
                                    <div className="rounded-lg border border-[#E4E7EC] bg-white px-2.5 py-1 text-xs text-[#6B7280]">
                                      Runtime: <span className="font-mono font-semibold text-[#111827]">{submissionResult.executionTimeMs} ms</span>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Error details (if any) */}
                              {submissionResult.errorDetails && (
                                <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3">
                                  <div className="mb-1 text-xs font-semibold uppercase tracking-wider text-[#B91C1C]">
                                    Error Details
                                  </div>
                                  <pre className="font-mono text-xs text-[#991B1B] whitespace-pre-wrap overflow-x-auto max-h-32">
                                    {submissionResult.errorDetails}
                                  </pre>
                                </div>
                              )}

                              {/* Test Case Breakdown */}
                              {submissionResult.testCaseResults && submissionResult.testCaseResults.length > 0 && (
                                <div className="flex flex-col gap-2">
                                  {/* Test Case Selector Tabs */}
                                  <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E4E7EC] pb-2">
                                    {submissionResult.testCaseResults.map((tc, idx) => {
                                      const isPassed = tc.status === 'PASSED';
                                      const isSelected = selectedTestCaseIndex === idx;
                                      return (
                                        <button
                                          key={tc.testCaseId || idx}
                                          type="button"
                                          onClick={() => setSelectedTestCaseIndex(idx)}
                                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                                            isSelected
                                              ? 'border-[#CBD2DC] bg-[#F1F3F6] text-[#111827] font-semibold'
                                              : 'border-transparent text-[#4B5563] hover:text-[#111827] hover:bg-[#F8FAFC]'
                                          }`}
                                        >
                                          <span
                                            className={`h-2 w-2 rounded-full ${
                                              isPassed ? 'bg-[#047857]' : 'bg-[#DC2626]'
                                            }`}
                                          />
                                          <span>
                                            Case {idx + 1}
                                            {tc.isHidden ? ' (Hidden)' : ''}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {/* Selected Test Case Detail */}
                                  {(() => {
                                    const tc = submissionResult.testCaseResults[selectedTestCaseIndex] || submissionResult.testCaseResults[0];
                                    if (!tc) return null;
                                    const isPassed = tc.status === 'PASSED';

                                    return (
                                      <div className="rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-3 space-y-2.5">
                                        <div className="flex items-center justify-between text-xs">
                                          <div className="flex items-center gap-2">
                                            <span className="font-semibold text-[#111827]">
                                              Case {selectedTestCaseIndex + 1}
                                            </span>
                                            <span
                                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                                isPassed
                                                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                                                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                                              }`}
                                            >
                                              {tc.status}
                                            </span>
                                            {tc.isHidden && (
                                              <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                                                Hidden Test Case
                                              </span>
                                            )}
                                          </div>
                                          {tc.executionTimeMs !== undefined && tc.executionTimeMs !== null && (
                                            <span className="font-mono tabular-nums text-[#6B7280]">
                                              {tc.executionTimeMs} ms
                                            </span>
                                          )}
                                        </div>

                                        {tc.isHidden ? (
                                          <div className="rounded-lg border border-[#E4E7EC] bg-white p-3 text-xs text-[#4B5563]">
                                            <div className="flex items-center gap-2 text-[#111827] mb-1">
                                              <svg className="h-4 w-4 text-[#0F766E]" viewBox="0 0 20 20" fill="currentColor">
                                                <path fillRule="evenodd" d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z" clipRule="evenodd" />
                                              </svg>
                                              <span className="font-medium">Confidential Test Case</span>
                                            </div>
                                            <p className="text-[11px] text-[#6B7280]">
                                              Inputs and expected outputs for hidden test cases are kept private on the server to prevent hardcoding.
                                            </p>
                                          </div>
                                        ) : (
                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                                            {tc.input !== undefined && tc.input !== null && (
                                              <div className="col-span-full">
                                                <div className="text-[11px] font-semibold text-[#6B7280] mb-1">Input</div>
                                                <pre className="font-mono text-xs rounded-md border border-[#E4E7EC] bg-white p-2 text-[#111827] overflow-x-auto whitespace-pre-wrap">
                                                  {tc.input}
                                                </pre>
                                              </div>
                                            )}
                                            {tc.expectedOutput !== undefined && tc.expectedOutput !== null && (
                                              <div>
                                                <div className="text-[11px] font-semibold text-[#6B7280] mb-1">Expected Output</div>
                                                <pre className="font-mono text-xs rounded-md border border-[#E4E7EC] bg-white p-2 text-[#047857] overflow-x-auto whitespace-pre-wrap">
                                                  {tc.expectedOutput}
                                                </pre>
                                              </div>
                                            )}
                                            {tc.actualOutput !== undefined && tc.actualOutput !== null && (
                                              <div>
                                                <div className="text-[11px] font-semibold text-[#6B7280] mb-1">Your Output</div>
                                                <pre className={`font-mono text-xs rounded-md border p-2 overflow-x-auto whitespace-pre-wrap ${
                                                  isPassed
                                                    ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                                                    : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                                                }`}>
                                                  {tc.actualOutput || '<Empty Output>'}
                                                </pre>
                                              </div>
                                            )}
                                            {tc.errorMessage && (
                                              <div className="col-span-full">
                                                <div className="text-[11px] font-semibold text-[#B91C1C] mb-1">Error</div>
                                                <pre className="font-mono text-xs rounded-md border border-[#FECACA] bg-[#FEF2F2] p-2 text-[#991B1B] overflow-x-auto whitespace-pre-wrap">
                                                  {tc.errorMessage}
                                                </pre>
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })()}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {activeConsoleTab === 'history' && (
                        <div className="flex h-full min-h-0 flex-col overflow-hidden">
                          <HistoryPanel ref={historyRef} onLoadCode={handleLoadFromHistory} problemId={problemId} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : (
            /* Standalone layout when no problemId is present */
            <div className="flex min-h-0 flex-1 flex-col gap-4 lg:flex-row">
              <section className="min-h-0 min-w-0 lg:flex-[2.1]">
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
                <div className="min-h-0 flex-[0.9]">
                  <OutputConsole
                    stdout={stdout}
                    stderr={stderr}
                    status={status}
                    executionTime={executionTime}
                    isRunning={isRunning}
                  />
                </div>
                <div className="min-h-0 flex-1">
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
