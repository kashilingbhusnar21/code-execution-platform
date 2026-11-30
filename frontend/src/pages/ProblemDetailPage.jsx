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
          <span className="inline-flex items-center rounded-md border border-[#3FB950]/30 bg-[#3FB950]/10 px-2.5 py-0.5 text-xs font-medium text-[#3FB950]">
            Easy
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center rounded-md border border-[#D29922]/30 bg-[#D29922]/10 px-2.5 py-0.5 text-xs font-medium text-[#D29922]">
            Medium
          </span>
        );
      case 'HARD':
        return (
          <span className="inline-flex items-center rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-2.5 py-0.5 text-xs font-medium text-[#F85149]">
            Hard
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-md border border-[#30363D] bg-[#1C2128] px-2.5 py-0.5 text-xs font-medium text-[#8B949E]">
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
      <div className="min-h-screen bg-[#0D1117] text-[#E6EDF3] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-[#58A6FF] border-t-transparent" />
          <p className="mt-3 text-xs font-medium text-[#8B949E]">Loading problem details...</p>
        </div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="min-h-screen bg-[#0D1117] text-[#E6EDF3] flex items-center justify-center p-4">
        <div className="text-center max-w-md p-8 rounded-xl border border-[#30363D] bg-[#161B22] shadow-sm">
          <p className="text-[#F85149] text-sm font-medium">{error || 'Problem not found'}</p>
          <Link
            to="/problems"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#30363D] bg-[#0D1117] px-3.5 py-1.5 text-xs font-medium text-[#58A6FF] hover:border-[#58A6FF] hover:bg-[#1C2128] transition-all"
          >
            ← Back to Problem List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0D1117] text-[#E6EDF3]">
      {/* Top Header */}
      <Navbar />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Navigation Breadcrumb & Title */}
        <div className="mb-6">
          <Link
            to="/problems"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#58A6FF] hover:underline mb-3"
          >
            ← Back to DSA Problems
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] sm:text-3xl">
              <span className="text-[#8B949E] mr-2">{problem.id}.</span>
              {problem.title}
            </h1>
            {getDifficultyBadge(problem.difficulty)}
            {isSolved && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#3FB950]/30 bg-[#3FB950]/15 px-2.5 py-0.5 text-xs font-medium text-[#3FB950]">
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
                className="rounded-md border border-[#30363D] bg-[#161B22] px-2 py-0.5 text-xs font-medium text-[#8B949E]"
              >
                {topic.name}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Problem Description & Details */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
              <h2 className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-3">
                Description
              </h2>
              <div className="prose prose-invert max-w-none text-[#E6EDF3] whitespace-pre-line text-sm leading-relaxed">
                {problem.description}
              </div>
            </div>

            {/* Constraints */}
            {problem.constraints && (
              <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
                <h2 className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-3">
                  Constraints
                </h2>
                <div className="text-[#E6EDF3] whitespace-pre-line text-xs leading-relaxed font-mono bg-[#0D1117] p-4 rounded-lg border border-[#30363D]">
                  {problem.constraints}
                </div>
              </div>
            )}

            {/* Sample Test Cases */}
            {problem.sampleTestCases && problem.sampleTestCases.length > 0 && (
              <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
                <h2 className="text-xs font-semibold text-[#8B949E] uppercase tracking-wider mb-4">
                  Sample Test Cases
                </h2>
                <div className="space-y-4">
                  {problem.sampleTestCases.map((testCase, index) => (
                    <div
                      key={testCase.id || index}
                      className="border border-[#30363D] rounded-lg p-4 bg-[#0D1117]"
                    >
                      <div className="mb-2">
                        <h3 className="font-semibold text-xs text-[#58A6FF]">
                          Example {index + 1}
                        </h3>
                        {testCase.explanation && (
                          <p className="text-xs text-[#8B949E] mt-1">
                            {testCase.explanation}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-[11px] font-medium text-[#8B949E] mb-1">
                            Input:
                          </label>
                          <pre className="bg-[#161B22] text-[#E6EDF3] p-2.5 rounded-md text-xs font-mono overflow-x-auto border border-[#30363D]">
                            {testCase.input}
                          </pre>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#8B949E] mb-1">
                            Expected Output:
                          </label>
                          <pre className="bg-[#161B22] text-[#3FB950] p-2.5 rounded-md text-xs font-mono overflow-x-auto border border-[#30363D]">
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
            <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-[#E6EDF3] mb-2">Ready to Code?</h2>
              <p className="text-xs text-[#8B949E] mb-4">
                Open this problem in CodeArena's IDE with pre-configured Java, Python, and C++ starter templates and real-time grading.
              </p>
              <button
                onClick={handleSolve}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#58A6FF] py-2.5 px-4 text-xs font-semibold text-[#0D1117] shadow-sm hover:bg-[#58A6FF]/90 transition-all"
              >
                <span>Open in Code Editor</span>
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Problem Limits Info */}
            <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-4">Execution Limits</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-[#30363D]/60">
                  <span className="text-[#8B949E]">Time Limit:</span>
                  <span className="font-mono font-medium text-[#E6EDF3]">{problem.timeLimit || 2000} ms</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-[#8B949E]">Memory Limit:</span>
                  <span className="font-mono font-medium text-[#E6EDF3]">{problem.memoryLimit || 256} MB</span>
                </div>
              </div>
            </div>

            {/* Topics */}
            {problem.topics && problem.topics.length > 0 && (
              <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-6 shadow-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-3">Topics</h2>
                <div className="flex flex-wrap gap-1.5">
                  {problem.topics.map((topic) => (
                    <span
                      key={topic.id}
                      className="rounded-md border border-[#30363D] bg-[#0D1117] px-2 py-0.5 text-xs font-medium text-[#8B949E]"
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
