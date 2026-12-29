import React from 'react';

const statusStyles = {
  ACCEPTED: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  SUCCESS: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]',
  WRONG_ANSWER: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  COMPILE_ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  COMPILATION_ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  RUNTIME_ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
  TIME_LIMIT_EXCEEDED: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  TIMEOUT: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]',
  PENDING: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  RUNNING: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]',
  ERROR: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]',
};

const OutputConsole = ({ stdout, stderr, status, executionTime, isRunning, hideHeader = false }) => {
  const hasStdout = Boolean(stdout && stdout.trim());
  const hasStderr = Boolean(stderr && stderr.trim());
  const isEmpty = !isRunning && !hasStdout && !hasStderr;
  const badgeClass = statusStyles[status] || 'border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]';

  return (
    <section className={`flex min-h-0 flex-1 flex-col overflow-hidden bg-white ${hideHeader ? '' : 'rounded-xl border border-[#E4E7EC] shadow-sm'}`}>
      {!hideHeader && (
        <div className="flex items-center justify-between border-b border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2.5 sm:px-5">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#111827]">Run Output</h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">Latest sample / custom input run</p>
          </div>
          {status && (
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${badgeClass}`}>
              {status.replace(/_/g, ' ')}
            </span>
          )}
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-auto bg-white px-4 py-3.5 font-mono text-sm text-[#111827] sm:px-5">
        {isRunning && (
          <div className="mb-3 flex items-center gap-2 text-xs font-sans text-[#4B5563]">
            <svg className="h-4 w-4 animate-spin text-[#0F766E]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            <span>Running code...</span>
          </div>
        )}

        {isEmpty && (
          <div className="rounded-lg border border-dashed border-[#CBD2DC] bg-[#F8FAFC] px-4 py-6 text-center font-sans text-xs text-[#6B7280]">
            No output yet. Run your code to see results.
          </div>
        )}

        {!isRunning && hasStdout && (
          <div className="mb-4">
            <div className="mb-1.5 flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              <span className="h-2 w-2 rounded-full bg-[#047857]" />
              stdout
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-3.5 py-3 text-xs leading-relaxed text-[#111827]">
              {stdout}
            </pre>
          </div>
        )}

        {!isRunning && hasStderr && (
          <div>
            <div className="mb-1.5 flex items-center gap-2 font-sans text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C]">
              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
              stderr
            </div>
            <pre className="whitespace-pre-wrap break-words rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-3 text-xs leading-relaxed text-[#991B1B]">
              {stderr}
            </pre>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2 text-xs text-[#6B7280] sm:px-5">
        {executionTime !== null && executionTime !== undefined && !isRunning ? (
          <span>
            Last Run Runtime <span className="font-mono font-semibold tabular-nums text-[#111827]">{executionTime} ms</span>
          </span>
        ) : (
          <span>{isRunning ? 'Measuring run time...' : 'Last Run Runtime unavailable'}</span>
        )}
        {hideHeader && status ? (
          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${badgeClass}`}>
            {status.replace(/_/g, ' ')}
          </span>
        ) : (
          <span className="text-[#6B7280]">
            Run status: {status ? status.replace(/_/g, ' ').toLowerCase() : 'idle'}
          </span>
        )}
      </div>
    </section>
  );
};

export default OutputConsole;
