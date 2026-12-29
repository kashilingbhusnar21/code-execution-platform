import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

const PRESETS = [
  { label: '15m', seconds: 15 * 60 },
  { label: '25m', seconds: 25 * 60 },
  { label: '45m', seconds: 45 * 60 },
];

const formatTime = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
};

const WorkspaceTimer = forwardRef(({ problemId }, ref) => {
  const [enabled, setEnabled] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [mode, setMode] = useState('stopwatch'); // 'stopwatch' | 'countdown'
  const [durationSec, setDurationSec] = useState(25 * 60);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [running, setRunning] = useState(false);
  const wrapRef = useRef(null);

  // Reset cleanly when switching problems
  useEffect(() => {
    setRunning(false);
    setElapsedSec(0);
  }, [problemId]);

  // Tick every second only when active & running
  useEffect(() => {
    if (!enabled || !running) return undefined;
    const id = setInterval(() => {
      setElapsedSec((prev) => (mode === 'countdown' ? Math.min(prev + 1, durationSec) : prev + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [enabled, running, mode, durationSec]);

  // Stop cleanly when countdown hits zero
  useEffect(() => {
    if (enabled && mode === 'countdown' && running && elapsedSec >= durationSec) {
      setRunning(false);
    }
  }, [enabled, mode, running, elapsedSec, durationSec]);

  // Close popover on outside click / Escape
  useEffect(() => {
    if (!popoverOpen) return undefined;
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setPopoverOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setPopoverOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [popoverOpen]);

  useImperativeHandle(ref, () => ({
    pauseAndGetElapsed: () => {
      if (!enabled || elapsedSec <= 0) return 0;
      setRunning(false);
      return elapsedSec;
    },
  }));

  const startStopwatch = () => {
    setMode('stopwatch');
    setElapsedSec(0);
    setEnabled(true);
    setRunning(true);
    setPopoverOpen(false);
  };

  const startCountdown = (seconds) => {
    setMode('countdown');
    setDurationSec(seconds);
    setElapsedSec(0);
    setEnabled(true);
    setRunning(true);
    setPopoverOpen(false);
  };

  const handleReset = () => {
    setElapsedSec(0);
    setRunning(false);
  };

  const handleDisable = () => {
    setRunning(false);
    setElapsedSec(0);
    setEnabled(false);
    setPopoverOpen(false);
  };

  const remainingSec = Math.max(0, durationSec - elapsedSec);
  const isTimeUp = enabled && mode === 'countdown' && remainingSec === 0;
  const isLow = enabled && mode === 'countdown' && remainingSec > 0 && remainingSec <= 120;
  const display = mode === 'countdown' ? formatTime(remainingSec) : formatTime(elapsedSec);

  return (
    <div className="relative flex items-center shrink-0" ref={wrapRef}>
      {!enabled ? (
        <button
          type="button"
          onClick={() => setPopoverOpen((prev) => !prev)}
          aria-label="Open practice timer"
          aria-expanded={popoverOpen}
          title="Practice timer (Stopwatch / Countdown)"
          className="inline-flex items-center gap-1 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-2 py-1 text-xs font-medium text-[#4B5563] transition-colors hover:border-[#CBD2DC] hover:bg-[#F1F3F6] hover:text-[#111827] whitespace-nowrap"
        >
          <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9 2h6" strokeLinecap="round" />
          </svg>
          <span className="hidden sm:inline">Timer</span>
        </button>
      ) : (
        <div
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-mono tabular-nums transition-colors ${
            isTimeUp
              ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
              : isLow
              ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
              : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
          }`}
          title={
            isTimeUp
              ? "Time's up — keep solving at your own pace"
              : mode === 'countdown'
              ? 'Countdown timer'
              : 'Stopwatch timer'
          }
        >
          <button
            type="button"
            onClick={() => (isTimeUp ? handleReset() : setRunning((r) => !r))}
            className="inline-flex items-center gap-1 font-semibold hover:opacity-80 whitespace-nowrap"
            aria-label={running ? 'Pause timer' : isTimeUp ? 'Reset timer' : 'Resume timer'}
          >
            {running ? (
              <svg className="h-3 w-3 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path d="M5.75 3a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75A.75.75 0 007.25 3h-1.5zm7 0a.75.75 0 00-.75.75v12.5c0 .414.336.75.75.75h1.5a.75.75 0 00.75-.75V3.75a.75.75 0 00-.75-.75h-1.5z" />
              </svg>
            ) : (
              <svg className="h-3 w-3 shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
              </svg>
            )}
            <span>{isTimeUp ? '00:00' : display}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset timer"
            aria-label="Reset timer"
            className="rounded p-0.5 hover:bg-black/5"
          >
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
              <path d="M3 12a9 9 0 109-9 9.75 9.75 0 00-6.74 2.74L3 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            onClick={handleDisable}
            title="Turn off timer"
            aria-label="Turn off timer"
            className="rounded p-0.5 hover:bg-black/5"
          >
            <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      )}

      {popoverOpen && !enabled && (
        <div className="absolute right-0 top-full mt-2 z-50 w-56 rounded-xl border border-[#E4E7EC] bg-white p-3 shadow-lg shadow-gray-900/10">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-2">
            Practice Timer
          </p>

          <button
            type="button"
            onClick={startStopwatch}
            className="flex w-full items-center justify-between rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-3 py-2 text-xs font-semibold text-[#111827] hover:border-[#99F6E4] hover:bg-[#F0FDFA] hover:text-[#0F766E] transition-colors"
          >
            <span>Stopwatch</span>
            <span className="font-mono text-[11px] text-[#6B7280]">00:00 ↑</span>
          </button>

          <p className="mt-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Countdown
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => startCountdown(p.seconds)}
                className="rounded-lg border border-[#CBD2DC] bg-white py-1.5 text-xs font-semibold tabular-nums text-[#374151] hover:border-[#99F6E4] hover:bg-[#F0FDFA] hover:text-[#0F766E] transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[10px] leading-snug text-[#6B7280]">
            Never locks your editor. Auto-pauses when your submission is Accepted.
          </p>
        </div>
      )}
    </div>
  );
});

WorkspaceTimer.displayName = 'WorkspaceTimer';

export default WorkspaceTimer;
