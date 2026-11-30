import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';

const ProblemDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isSolved, setIsSolved] = useState(false);

  useEffect(() => {
    fetchProblem();
    if (api.isAuthenticated()) {
      fetchProgress();
    }
  }, [id]);

  const fetchProblem = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await api.getProblemById(id);
      setProblem(data);
    } catch (err) {
      setError('Failed to load problem');
      console.error('Error fetching problem:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchProgress = async () => {
    try {
      const progress = await api.getUserProgress();
      if (progress && progress.solvedProblemIds) {
        const solved = progress.solvedProblemIds.some((pId) => String(pId) === String(id));
        setIsSolved(solved);
      }
    } catch (err) {
      console.error('Error checking solved status:', err);
    }
  };

  const getDifficultyBadge = (difficulty) => {
    switch (difficulty) {
      case 'EASY':
        return (
          <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/10">
            Easy
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 shadow-sm shadow-amber-500/10">
            Medium
          </span>
        );
      case 'HARD':
        return (
          <span className="inline-flex items-center rounded-full border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-xs font-semibold text-rose-300 shadow-sm shadow-rose-500/10">
            Hard
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-slate-300">
            {difficulty}
          </span>
        );
    }
  };

  const handleSolve = () => {
    navigate(`/editor?problemId=${id}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
          <p className="mt-3 text-xs font-medium text-slate-300">Loading problem details...</p>
        </div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="min-h-screen bg-[#0b1120] text-slate-100 flex items-center justify-center p-4">
        <div className="text-center max-w-md p-8 rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-2xl backdrop-blur-xl">
          <p className="text-rose-400 text-sm font-medium">{error || 'Problem not found'}</p>
          <Link
            to="/problems"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-medium text-cyan-300 hover:border-cyan-400/50 hover:bg-cyan-500/20 transition-all shadow-sm"
          >
            ← Back to Problem List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />

      {/* Top Header */}
      <Navbar />

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Breadcrumb & Title */}
        <div className="mb-6">
          <Link
            to="/problems"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 mb-3"
          >
            ← Back to DSA Problems
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              <span className="text-slate-400 mr-2">{problem.id}.</span>
              {problem.title}
            </h1>
            {getDifficultyBadge(problem.difficulty)}
            {isSolved && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/10">
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
                <span>Solved</span>
              </span>
            )}
          </div>

          <div className="flex gap-1.5 flex-wrap">
            {problem.topics && problem.topics.map((topic) => (
              <span
                key={topic.id}
                className="rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-sky-300"
              >
                {topic.name}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Problem Description & Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
              <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                Description
              </h2>
              <div className="prose prose-invert max-w-none text-slate-200 whitespace-pre-line text-sm leading-relaxed">
                {problem.description}
              </div>
            </div>

            {/* Constraints */}
            {problem.constraints && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
                <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-3">
                  Constraints
                </h2>
                <div className="text-slate-200 whitespace-pre-line text-xs leading-relaxed font-mono bg-slate-950/80 p-4 rounded-xl border border-slate-800">
                  {problem.constraints}
                </div>
              </div>
            )}

            {/* Sample Test Cases */}
            {problem.sampleTestCases && problem.sampleTestCases.length > 0 && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
                <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-4">
                  Sample Test Cases
                </h2>
                <div className="space-y-4">
                  {problem.sampleTestCases.map((testCase, index) => (
                    <div
                      key={testCase.id || index}
                      className="border border-slate-800 rounded-xl p-4 bg-slate-950/80"
                    >
                      <div className="mb-2">
                        <h3 className="font-semibold text-xs text-cyan-300">
                          Example {index + 1}
                        </h3>
                        {testCase.explanation && (
                          <p className="text-xs text-slate-400 mt-1">
                            {testCase.explanation}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-[11px] font-medium text-slate-400 mb-1">
                            Input:
                          </label>
                          <pre className="bg-slate-900 text-slate-100 p-2.5 rounded-lg text-xs font-mono overflow-x-auto border border-slate-800">
                            {testCase.input}
                          </pre>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-slate-400 mb-1">
                            Expected Output:
                          </label>
                          <pre className="bg-slate-900 text-emerald-300 p-2.5 rounded-lg text-xs font-mono overflow-x-auto border border-slate-800">
                            {testCase.expectedOutput}
                          </pre>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Solve Action */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
              <h2 className="text-sm font-semibold text-white mb-2">Ready to Code?</h2>
              <p className="text-xs text-slate-300 mb-4">
                Open this problem in CodeArena's IDE with pre-configured Java, Python, and C++ starter templates and real-time grading.
              </p>
              <button
                onClick={handleSolve}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-400 py-3 px-4 text-xs sm:text-sm font-bold text-slate-950 shadow-lg shadow-cyan-500/25 hover:brightness-110 transition-all"
              >
                <span>Open in Code Editor</span>
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Problem Limits Info */}
            <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-4">Execution Limits</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
                  <span className="text-slate-400">Time Limit:</span>
                  <span className="font-mono font-medium text-slate-100">{problem.timeLimit || 2000} ms</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-slate-400">Memory Limit:</span>
                  <span className="font-mono font-medium text-slate-100">{problem.memoryLimit || 256} MB</span>
                </div>
              </div>
            </div>

            {/* Topics */}
            {problem.topics && problem.topics.length > 0 && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-6 backdrop-blur-xl shadow-xl shadow-black/20">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300 mb-3">Topics</h2>
                <div className="flex flex-wrap gap-1.5">
                  {problem.topics.map((topic) => (
                    <span
                      key={topic.id}
                      className="rounded-lg border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-sky-300"
                    >
                      {topic.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default ProblemDetailPage;
