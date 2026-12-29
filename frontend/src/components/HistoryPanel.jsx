import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useState,
} from 'react';
import { api } from '../services/api';

const STATUS_META = {
  ACCEPTED: { label: 'Accepted', tone: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]' },
  SUCCESS: { label: 'Success', tone: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]' },
  WRONG_ANSWER: { label: 'Wrong Answer', tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' },
  COMPILE_ERROR: { label: 'Compile Error', tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' },
  COMPILATION_ERROR: { label: 'Compilation Error', tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' },
  RUNTIME_ERROR: { label: 'Runtime Error', tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' },
  TIME_LIMIT_EXCEEDED: { label: 'Time Limit Exceeded', tone: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]' },
  TIMEOUT: { label: 'Timeout', tone: 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]' },
  PENDING: { label: 'Pending', tone: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' },
  RUNNING: { label: 'Running', tone: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]' },
  ERROR: { label: 'Error', tone: 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]' },
};

const HistoryPanel = forwardRef(({ onLoadCode, problemId }, ref) => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [activeId, setActiveId] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getHistory(problemId);
      setHistory(Array.isArray(data) ? data : []);
    } catch (err) {
      setError('Failed to load history');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([]);
    setError(null);
    setActiveId(null);
  };

  useImperativeHandle(ref, () => ({
    refresh: loadHistory,
    clearHistory,
  }));

  useEffect(() => {
    loadHistory();
  }, [problemId]);

  const handleLoadCode = async (item) => {
    setLoadingId(item.id);
    setError(null);
    try {
      const code = await api.getCodeById(item.id);
      onLoadCode({
        code,
        language: item.language,
      });
      setActiveId(item.id);
    } catch (err) {
      console.error('Failed to load code:', err);
      setError('Failed to load code for this submission');
    } finally {
      setLoadingId(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return String(dateString);
    return date.toLocaleString();
  };

  const getStatusMeta = (status) => STATUS_META[status] || {
    label: String(status || 'Unknown').replace(/_/g, ' '),
    tone: 'border-[#E4E7EC] bg-[#F1F3F6] text-[#4B5563]',
  };

  return (
    <section className="flex h-full flex-col overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-[#E4E7EC] bg-[#F8FAFC] px-4 py-2.5 sm:px-5">
        <div>
          <h2 className="text-sm font-semibold text-[#111827]">History</h2>
          <p className="mt-0.5 text-xs text-[#6B7280]">Recent submissions and outcomes</p>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DC] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F1F3F6] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <svg className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 4v6h6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 20v-6h-6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M20 8a8 8 0 00-13.66-5.66L4 4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M4 16a8 8 0 0013.66 5.66L20 20" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Refresh
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 sm:px-4">
        {loading && (
          <div className="flex items-center justify-center gap-2 rounded-lg border border-[#E4E7EC] bg-[#F8FAFC] px-4 py-8 text-xs text-[#4B5563]">
            <svg className="h-4 w-4 animate-spin text-[#0F766E]" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-90" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Loading history...
          </div>
        )}

        {!loading && error && (
          <div className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-5 text-xs text-[#B91C1C]">
            {error}
          </div>
        )}

        {!loading && !error && history.length === 0 && (
          <div className="rounded-lg border border-dashed border-[#CBD2DC] bg-[#F8FAFC] px-4 py-8 text-center text-xs text-[#6B7280]">
            No submissions yet
          </div>
        )}

        {!loading && history.length > 0 && (
          <div className="space-y-2">
            {history.map((item) => {
              const meta = getStatusMeta(item.status);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleLoadCode(item)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    activeId === item.id
                      ? 'border-[#99F6E4] bg-[#F0FDFA]'
                      : 'border-[#E4E7EC] bg-white hover:border-[#CBD2DC] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#111827]">
                          {String(item.language || 'unknown').toUpperCase()}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${meta.tone}`}>
                          {meta.label}
                        </span>
                        {item.totalCount != null && item.totalCount > 0 && (
                          <span className="rounded-md border border-[#E4E7EC] bg-white px-2 py-0.5 text-[10px] font-medium tabular-nums text-[#4B5563]">
                            {item.passedCount != null ? item.passedCount : 0}/{item.totalCount} passed
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] tabular-nums text-[#6B7280]">
                        <span>{formatDate(item.createdAt)}</span>
                        {item.executionTime != null && <span>{item.executionTime} ms</span>}
                        {loadingId === item.id && <span className="font-medium text-[#0F766E]">Loading...</span>}
                      </div>
                    </div>

                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-[#9CA3AF]" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M8 5l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>

                  <div
                    className="mt-2 text-xs leading-5 text-[#4B5563]"
                    style={{
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {item.output ? item.output.slice(0, 140) : 'No output captured for this submission.'}
                    {item.output && item.output.length > 140 ? '...' : ''}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
});

HistoryPanel.displayName = 'HistoryPanel';

export default HistoryPanel;
