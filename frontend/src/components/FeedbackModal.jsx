import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../services/api';

const FEEDBACK_TYPES = [
  { key: 'BUG', label: 'Bug', activeCls: 'border-red-300 bg-red-50 text-red-700' },
  { key: 'SUGGESTION', label: 'Suggestion', activeCls: 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]' },
  { key: 'REVIEW', label: 'Review', activeCls: 'border-emerald-300 bg-emerald-50 text-emerald-700' },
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/40 p-4 backdrop-blur-[2px]"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-modal-title"
        className="w-full max-w-md rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h2 id="feedback-modal-title" className="text-base font-bold text-[#111827]">
              Send Feedback
            </h2>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              Report a bug, suggest an idea, or share a quick review.
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close feedback modal"
            className="rounded-lg border border-[#E4E7EC] p-1.5 text-[#6B7280] hover:bg-[#F1F3F6] hover:text-[#111827] transition-colors"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {submitted ? (
          <div className="py-4 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-emerald-200 bg-emerald-50 text-emerald-700">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <p className="text-sm font-bold text-[#111827]">Thanks for sharing!</p>
            <p className="mt-1 text-xs text-[#6B7280]">
              Your feedback was saved and helps improve CodeArena.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D645E] transition-colors"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#374151]">Type</label>
              <div className="grid grid-cols-3 gap-2">
                {FEEDBACK_TYPES.map((item) => {
                  const active = type === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setType(item.key)}
                      className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                        active
                          ? item.activeCls
                          : 'border-[#E4E7EC] bg-[#F6F7F9] text-[#4B5563] hover:border-[#CBD2DC] hover:text-[#111827]'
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
                <label htmlFor="feedback-message" className="text-xs font-semibold text-[#374151]">
                  Message
                </label>
                <span className={`text-[11px] tabular-nums ${trimmedLen > 1000 ? 'text-[#B91C1C]' : 'text-[#6B7280]'}`}>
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
                className="w-full resize-none rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2.5 text-sm text-[#111827] outline-none placeholder:text-[#6B7280] focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15"
              />
              <p className="mt-1.5 text-[11px] text-[#6B7280] truncate">
                Page attached automatically: <span className="font-mono text-[#374151]">{pagePath}</span>
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#0F766E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0D645E] disabled:opacity-60 transition-colors"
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
