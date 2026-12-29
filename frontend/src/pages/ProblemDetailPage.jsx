import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DifficultyBadge from '../components/ui/DifficultyBadge';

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

  const getDifficultyBadge = (difficulty) => <DifficultyBadge difficulty={difficulty} size="md" />;

  const handleSolve = () => {
    navigate(`/editor?problemId=${id}`);
  };

  if (loading) {
    return (
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827] flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
          <p className="mt-3 text-xs font-medium text-[#4B5563]">Loading problem details...</p>
        </div>
      </div>
    );
  }

  if (error || !problem) {
    return (
      <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827] flex items-center justify-center p-4">
        <div className="text-center max-w-md p-8 rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
          <p className="text-red-700 text-sm font-medium">{error || 'Problem not found'}</p>
          <Link
            to="/problems"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-[#CBD2DC] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F1F3F6] transition-colors"
          >
            ← Back to Problem List
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link
            to="/problems"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E] hover:text-[#0D645E] mb-3"
          >
            ← Back to DSA Problems
          </Link>
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
              <span className="tabular-nums text-[#6B7280] mr-2">{problem.id}.</span>
              {problem.title}
            </h1>
            {getDifficultyBadge(problem.difficulty)}
            {isSolved && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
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
                className="rounded-md border border-[#E4E7EC] bg-white px-2.5 py-1 text-xs font-medium text-[#4B5563]"
              >
                {topic.name}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
              <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
                Description
              </h2>
              <div className="max-w-none text-[#111827] whitespace-pre-line text-sm leading-relaxed">
                {problem.description}
              </div>
            </div>

            {problem.constraints && (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
                <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-3">
                  Constraints
                </h2>
                <div className="text-[#111827] whitespace-pre-line text-xs leading-relaxed font-mono bg-[#F1F3F6] p-4 rounded-lg border border-[#E4E7EC]">
                  {problem.constraints}
                </div>
              </div>
            )}

            {problem.sampleTestCases && problem.sampleTestCases.length > 0 && (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
                <h2 className="text-xs font-semibold text-[#6B7280] uppercase tracking-wider mb-4">
                  Sample Test Cases
                </h2>
                <div className="space-y-4">
                  {problem.sampleTestCases.map((testCase, index) => (
                    <div
                      key={testCase.id || index}
                      className="border border-[#E4E7EC] rounded-lg p-4 bg-[#F6F7F9]"
                    >
                      <div className="mb-2">
                        <h3 className="font-semibold text-xs text-[#0F766E]">
                          Example {index + 1}
                        </h3>
                        {testCase.explanation && (
                          <p className="text-xs text-[#4B5563] mt-1">
                            {testCase.explanation}
                          </p>
                        )}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-[11px] font-medium text-[#6B7280] mb-1">
                            Input:
                          </label>
                          <pre className="bg-white text-[#111827] p-2.5 rounded-lg text-xs font-mono overflow-x-auto border border-[#E4E7EC]">
                            {testCase.input}
                          </pre>
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#6B7280] mb-1">
                            Expected Output:
                          </label>
                          <pre className="bg-white text-emerald-700 p-2.5 rounded-lg text-xs font-mono overflow-x-auto border border-[#E4E7EC]">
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

          <div className="space-y-5">
            <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
              <h2 className="text-sm font-semibold text-[#111827] mb-2">Ready to Code?</h2>
              <p className="text-xs text-[#4B5563] mb-4 leading-relaxed">
                Open this problem in CodeArena&apos;s IDE with pre-configured Java, Python, and C++ starter templates and real-time grading.
              </p>
              <button
                onClick={handleSolve}
                className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#0F766E] py-2.5 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D645E] transition-colors"
              >
                <span>Open in Code Editor</span>
                <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">Execution Limits</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-[#E4E7EC]">
                  <span className="text-[#6B7280]">Time Limit:</span>
                  <span className="font-mono font-medium tabular-nums text-[#111827]">{problem.timeLimit || 2000} ms</span>
                </div>
                <div className="flex justify-between items-center py-1.5">
                  <span className="text-[#6B7280]">Memory Limit:</span>
                  <span className="font-mono font-medium tabular-nums text-[#111827]">{problem.memoryLimit || 256} MB</span>
                </div>
              </div>
            </div>

            {problem.topics && problem.topics.length > 0 && (
              <div className="rounded-xl border border-[#E4E7EC] bg-white p-6 shadow-sm">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">Topics</h2>
                <div className="flex flex-wrap gap-1.5">
                  {problem.topics.map((topic) => (
                    <span
                      key={topic.id}
                      className="rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-2.5 py-1 text-xs font-medium text-[#4B5563]"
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
