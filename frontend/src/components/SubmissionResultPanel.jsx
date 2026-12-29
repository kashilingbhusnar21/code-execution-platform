import React from 'react';

const LANGUAGE_LABELS = {
  java: 'Java',
  python: 'Python',
  cpp: 'C++',
};

const formatDuration = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m}m ${String(r).padStart(2, '0')}s`;
  if (m > 0) return `${m}m ${String(r).padStart(2, '0')}s`;
  return `${r}s`;
};

export default function SubmissionResultPanel({
  isSubmitting,
  submissionResult,
  selectedTestCaseIndex,
  setSelectedTestCaseIndex,
  language,
  solvedSeconds = 0,
  onBackToDescription,
}) {
  if (isSubmitting) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="relative flex h-10 w-10 items-center justify-center">
          <div className="absolute h-10 w-10 animate-ping rounded-full bg-[#047857]/15" />
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#047857] border-t-transparent" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[#111827]">Evaluating Test Cases...</p>
          <p className="mt-1 text-xs text-[#6B7280]">
            Running your submission against all test cases in an isolated sandbox.
          </p>
        </div>
      </div>
    );
  }

  if (!submissionResult) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-2 p-6 text-center text-[#6B7280]">
        <svg className="h-9 w-9 text-[#CBD2DC]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <p className="text-sm font-semibold text-[#111827]">No Submission Yet</p>
        <p className="max-w-xs text-xs text-[#6B7280]">
          Click <span className="font-semibold text-[#047857]">Submit</span> below the editor to evaluate your solution against all test cases.
        </p>
      </div>
    );
  }

  const status = submissionResult.status;
  const isAccepted = status === 'ACCEPTED';
  const isWrong = status === 'WRONG_ANSWER';
  const isCompile = status === 'COMPILE_ERROR' || status === 'COMPILATION_ERROR';
  const isTle = status === 'TIME_LIMIT_EXCEEDED' || status === 'TIMEOUT';
  const runtimeMs = submissionResult.executionTimeMs ?? submissionResult.executionTime;
  const langLabel = LANGUAGE_LABELS[language] || String(language || '').toUpperCase();
  const hasHiddenCases = Boolean(submissionResult.testCaseResults?.some((tc) => tc.isHidden));
  const passed = submissionResult.passedCount ?? submissionResult.totalCount;
  const total = submissionResult.totalCount;
  const passPct = total != null && total > 0 ? Math.round(((passed ?? 0) / total) * 100) : isAccepted ? 100 : 0;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-5 space-y-4">
      {/* Verdict Card */}
      {isAccepted ? (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#047857] text-white">
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
                    clipRule="evenodd"
                  />
                </svg>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#065F46] leading-tight">
                    Accepted
                  </h2>
                  {solvedSeconds > 0 && (
                    <span className="rounded-full border border-[#A7F3D0] bg-white px-2 py-0.5 text-[10px] font-semibold tabular-nums text-[#047857]">
                      Solved in {formatDuration(solvedSeconds)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#047857]">
                  {hasHiddenCases
                    ? 'All visible and hidden test cases passed.'
                    : 'All test cases passed successfully.'}
                </p>
              </div>
            </div>

            {onBackToDescription && (
              <button
                type="button"
                onClick={onBackToDescription}
                className="rounded-lg border border-[#A7F3D0] bg-white px-2.5 py-1 text-xs font-semibold text-[#047857] hover:bg-[#F0FDFA] transition-colors"
              >
                Description
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5 tabular-nums">
            <div className="rounded-lg border border-[#A7F3D0]/80 bg-white px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Submission Runtime
              </p>
              <p className="mt-1 text-lg font-bold leading-none text-[#111827] font-mono">
                {runtimeMs != null ? `${runtimeMs}` : '—'}
                {runtimeMs != null && <span className="ml-0.5 text-xs font-medium text-[#6B7280]">ms</span>}
              </p>
            </div>
            <div className="rounded-lg border border-[#A7F3D0]/80 bg-white px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Test Cases
              </p>
              <p className="mt-1 text-lg font-bold leading-none text-[#047857]">
                {passPct}%
                {total != null && (
                  <span className="ml-1.5 text-[11px] font-semibold text-[#6B7280]">
                    {passed}/{total}
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-lg border border-[#A7F3D0]/80 bg-white px-3 py-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
                Language
              </p>
              <p className="mt-1 text-lg font-bold leading-none text-[#111827]">
                {langLabel || '—'}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#374151] border-t border-[#A7F3D0]/70 pt-2.5">
            Next: Compare time &amp; space complexity or try solving with an alternate approach.
          </p>
        </div>
      ) : (
        <div
          className={`rounded-xl border p-4 ${
            isTle
              ? 'border-[#FDE68A] bg-[#FFFBEB]'
              : 'border-[#FECACA] bg-[#FEF2F2]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  isTle ? 'bg-[#D97706] text-white' : 'bg-[#DC2626] text-white'
                }`}
              >
                {isTle ? (
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-13a.75.75 0 00-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 000-1.5h-3.25V5z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </div>
              <div>
                <h2 className={`text-base font-bold leading-tight ${isTle ? 'text-[#92400E]' : 'text-[#991B1B]'}`}>
                  {isWrong
                    ? 'Wrong Answer'
                    : isCompile
                    ? 'Compile Error'
                    : isTle
                    ? 'Time Limit Exceeded'
                    : status?.replace(/_/g, ' ') || 'Evaluation Failed'}
                </h2>
                <p className={`text-xs ${isTle ? 'text-[#B45309]' : 'text-[#B91C1C]'}`}>
                  {isWrong
                    ? 'Output did not match expected output'
                    : isCompile
                    ? 'Fix syntax or type errors and try again'
                    : isTle
                    ? 'Optimize time complexity to fit the time limit'
                    : 'Review details below and retry'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 tabular-nums">
              {total != null && (
                <span className="rounded-md border border-[#E4E7EC] bg-white px-2.5 py-1 text-xs font-semibold text-[#111827]">
                  {submissionResult.passedCount ?? 0}/{total} passed
                </span>
              )}
              {runtimeMs != null && (
                <span className="rounded-md border border-[#E4E7EC] bg-white px-2.5 py-1 font-mono text-xs text-[#4B5563]">
                  Submission: {runtimeMs} ms
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error Details */}
      {submissionResult.errorDetails && (
        <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3">
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#B91C1C]">
            Error Details
          </div>
          <pre className="max-h-40 overflow-x-auto whitespace-pre-wrap font-mono text-xs text-[#991B1B]">
            {submissionResult.errorDetails}
          </pre>
        </div>
      )}

      {/* Test Case Breakdown */}
      {submissionResult.testCaseResults && submissionResult.testCaseResults.length > 0 && (
        <div className="space-y-3">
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
                      ? 'border-[#CBD2DC] bg-[#F1F3F6] font-semibold text-[#111827]'
                      : 'border-transparent text-[#4B5563] hover:bg-[#F8FAFC] hover:text-[#111827]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${isPassed ? 'bg-[#047857]' : 'bg-[#DC2626]'}`} />
                  <span>
                    Case {idx + 1}
                    {tc.isHidden ? ' (Hidden)' : ''}
                  </span>
                </button>
              );
            })}
          </div>

          {(() => {
            const tc =
              submissionResult.testCaseResults[selectedTestCaseIndex] ||
              submissionResult.testCaseResults[0];
            if (!tc) return null;
            const isPassed = tc.status === 'PASSED';

            return (
              <div className="space-y-3 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#111827]">
                      Case {selectedTestCaseIndex + 1}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                        isPassed
                          ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                          : 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {tc.status}
                    </span>
                    {tc.isHidden && (
                      <span className="rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-medium text-[#1D4ED8]">
                        Hidden
                      </span>
                    )}
                  </div>
                  {tc.executionTimeMs != null && (
                    <span className="font-mono tabular-nums text-[#6B7280]">
                      {tc.executionTimeMs} ms
                    </span>
                  )}
                </div>

                {tc.isHidden ? (
                  <div className="rounded-lg border border-[#E4E7EC] bg-white p-3 text-[#4B5563]">
                    <div className="mb-1 flex items-center gap-2 font-semibold text-[#111827]">
                      <svg className="h-4 w-4 text-[#0F766E]" viewBox="0 0 20 20" fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M10 2a4 4 0 00-4 4v2H5a2 2 0 00-2 2v6a2 2 0 002 2h10a2 2 0 002-2v-6a2 2 0 00-2-2h-1V6a4 4 0 00-4-4zm2 6V6a2 2 0 10-4 0v2h4z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>Confidential Test Case</span>
                    </div>
                    <p className="text-[11px] text-[#6B7280]">
                      Inputs and expected outputs for hidden test cases stay private on the server.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {tc.input != null && (
                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-[#6B7280]">Input</div>
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-[#E4E7EC] bg-white p-2.5 font-mono text-xs text-[#111827]">
                          {tc.input}
                        </pre>
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {tc.expectedOutput != null && (
                        <div>
                          <div className="mb-1 text-[11px] font-semibold text-[#6B7280]">Expected Output</div>
                          <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-[#E4E7EC] bg-white p-2.5 font-mono text-xs text-[#047857]">
                            {tc.expectedOutput}
                          </pre>
                        </div>
                      )}
                      {tc.actualOutput != null && (
                        <div>
                          <div className="mb-1 text-[11px] font-semibold text-[#6B7280]">Your Output</div>
                          <pre
                            className={`overflow-x-auto whitespace-pre-wrap rounded-md border p-2.5 font-mono text-xs ${
                              isPassed
                                ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46]'
                                : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                            }`}
                          >
                            {tc.actualOutput || '<Empty Output>'}
                          </pre>
                        </div>
                      )}
                    </div>
                    {tc.errorMessage && (
                      <div>
                        <div className="mb-1 text-[11px] font-semibold text-[#B91C1C]">Error</div>
                        <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-[#FECACA] bg-[#FEF2F2] p-2.5 font-mono text-xs text-[#991B1B]">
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
  );
}
