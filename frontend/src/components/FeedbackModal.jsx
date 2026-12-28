import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';

const FEEDBACK_TYPES = [
  { key: 'BUG', label: 'Bug', activeCls: 'border-rose-500/50 bg-rose-500/15 text-rose-200' },
  { key: 'SUGGESTION', label: 'Suggestion', activeCls: 'border-sky-500/50 bg-sky-500/15 text-sky-200' },
  { key: 'REVIEW', label: 'Review', activeCls: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200' },
];

export default function FeedbackModal({ isOpen, onClose }) {
  const location = useLocation();
  const [type, setType] = useState('BUG');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const pagePath = `${location.pathname}${location.search || ''}` || '/';

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setSubmitted(false);
    setMessage('');
    setType('BUG');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const trimmedLen = message.trim().length;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (trimmedLen < 10) {
      setError('Please write at least 10 characters.');
      return;
    }
    if (trimmedLen > 1000) {
      setError('Please keep your message under 1000 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await api.submitFeedback({
        type,
        message: message.trim(),
        pagePath,
      });
      setSubmitted(true);
      setMessage('');
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' && err.response.data.trim()) ||
        'Could not send feedback right now. Please try again.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-modal-title"
        className="w-full max-w-md rounded-2xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 id="feedback-modal-title" className="text-lg font-bold text-white">
              Send Feedback
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Report a bug, suggest an idea, or share a quick review.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close feedback modal"
            className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-slate-500 hover:text-white transition-colors"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {submitted ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-sm font-bold text-white">Thanks for sharing!</p>
            <p className="mt-1 text-xs text-slate-400">
              Your feedback was saved and helps improve CodeArena.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-5 py-2 text-xs font-bold text-slate-950 hover:brightness-110 transition-all"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-slate-300">Type</label>
              <div className="grid grid-cols-3 gap-2">
                {FEEDBACK_TYPES.map((item) => {
                  const active = type === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setType(item.key)}
                      className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                        active
                          ? item.activeCls
                          : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label htmlFor="feedback-message" className="text-xs font-semibold text-slate-300">
                  Message
                </label>
                <span className={`text-[11px] ${trimmedLen > 1000 ? 'text-rose-300' : 'text-slate-400'}`}>
                  {trimmedLen}/1000
                </span>
              </div>
              <textarea
                id="feedback-message"
                rows={4}
                maxLength={1000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  type === 'BUG'
                    ? 'What happened and which button or step broke?'
                    : type === 'SUGGESTION'
                    ? 'What feature or improvement would help you most?'
                    : 'Share your honest thoughts about CodeArena...'
                }
                required
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-400 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500/30"
              />
              <p className="mt-1.5 text-[11px] text-slate-400 truncate">
                Page attached automatically: <span className="font-mono text-slate-300">{pagePath}</span>
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 px-5 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-cyan-500/20 hover:brightness-110 disabled:opacity-60 transition-all"
              >
                {submitting ? 'Sending...' : 'Send Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
