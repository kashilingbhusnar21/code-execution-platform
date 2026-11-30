import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DsaProgressCard from '../components/DsaProgressCard';

const ProblemListPage = () => {
  const [problems, setProblems] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL'); // 'ALL' | 'SOLVED' | 'UNSOLVED'
  const [userProgress, setUserProgress] = useState(null);
  const [attemptingCount, setAttemptingCount] = useState(0);
  const isAuth = api.isAuthenticated();

  const difficulties = ['EASY', 'MEDIUM', 'HARD'];

  useEffect(() => {
    fetchProblems();
    fetchTopics();
    if (isAuth) {
      fetchProgress();
    }
  }, []);

  useEffect(() => {
    if (searchKeyword || selectedDifficulty || selectedTopic) {
      handleFilter();
    } else {
      fetchProblems();
    }
  }, [searchKeyword, selectedDifficulty, selectedTopic]);

  const fetchProblems = async () => {
    try {
      setLoading(true);
      const data = await api.getAllProblems();
      setProblems(data);
    } catch (error) {
      console.error('Error fetching problems:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTopics = async () => {
    try {
      const data = await api.getAllTopics();
      setTopics(data);
    } catch (error) {
      console.error('Error fetching topics:', error);
    }
  };

  const fetchProgress = async () => {
    try {
      const progress = await api.getUserProgress();
      setUserProgress(progress);
      try {
        const history = await api.getHistory();
        if (Array.isArray(history)) {
          const solvedSet = new Set((progress?.solvedProblemIds || []).map(String));
          const attemptingSet = new Set(
            history
              .map((h) => h.problemId)
              .filter((id) => id != null && !solvedSet.has(String(id)))
          );
          setAttemptingCount(attemptingSet.size);
        }
      } catch (histErr) {
        console.warn('Could not fetch history for attempting count:', histErr);
      }
    } catch (error) {
      console.error('Error fetching user progress:', error);
    }
  };

  const handleFilter = async () => {
    try {
      setLoading(true);
      let data;
      if (searchKeyword) {
        data = await api.searchProblems(searchKeyword);
      } else if (selectedDifficulty && selectedTopic) {
        data = await api.filterProblems(selectedDifficulty, selectedTopic);
      } else if (selectedDifficulty) {
        data = await api.getProblemsByDifficulty(selectedDifficulty);
      } else if (selectedTopic) {
        data = await api.getProblemsByTopic(selectedTopic);
      } else {
        data = await api.getAllProblems();
      }
      setProblems(data);
    } catch (error) {
      console.error('Error filtering problems:', error);
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyBadge = (difficulty) => {
    switch (difficulty) {
      case 'EASY':
        return (
          <span className="inline-flex items-center rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/10">
            Easy
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300 shadow-sm shadow-amber-500/10">
            Medium
          </span>
        );
      case 'HARD':
        return (
          <span className="inline-flex items-center rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-300 shadow-sm shadow-rose-500/10">
            Hard
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
            {difficulty}
          </span>
        );
    }
  };

  const solvedProblemIds = userProgress?.solvedProblemIds || [];

  const displayedProblems = problems.filter((problem) => {
    const isSolved = solvedProblemIds.includes(problem.id);
    if (selectedStatus === 'SOLVED') return isSolved;
    if (selectedStatus === 'UNSOLVED') return !isSolved;
    return true;
  });

  return (
    <div className="min-h-screen bg-[#0b1120] text-slate-100 relative overflow-hidden">
      {/* Dynamic ambient radial gradients for depth and rich tech atmosphere */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_35%),radial-gradient(circle_at_top_right,rgba(16,185,129,0.10),transparent_30%),linear-gradient(to_bottom,rgba(15,23,42,0.96),rgba(2,6,23,1))] pointer-events-none" />

      {/* Navigation Bar */}
      <Navbar />

      {/* Main Content Container */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Problem Library Section Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Problem Library
              </h1>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-semibold text-sky-300 shadow-sm shadow-sky-500/10">
                {problems.length} problems
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-cyan-400 tracking-wide">
              Built by Kashiling Bhusnar
            </p>
            <p className="mt-1 text-sm text-slate-300">
              Practice curated DSA problems with live multi-language evaluation
            </p>
          </div>

          {/* Open Code Editor Action Button */}
          <Link
            to="/editor"
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-xs sm:text-sm font-semibold text-cyan-200 shadow-lg shadow-cyan-500/15 hover:border-cyan-400 hover:bg-cyan-500/25 hover:text-white transition-all group"
          >
            <svg
              className="h-4 w-4 text-cyan-300 transition-transform group-hover:scale-110"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <polyline points="16 18 22 12 16 6" />
              <polyline points="8 6 2 12 8 18" />
            </svg>
            <span>Open Code Editor</span>
          </Link>
        </div>

        {/* DSA Progress Section with Circular Donut/Pie Chart */}
        {isAuth && userProgress && (
          <DsaProgressCard
            userProgress={userProgress}
            problems={problems}
            attemptingCount={attemptingCount}
          />
        )}

        {/* Filter Section */}
        <section className="rounded-2xl border border-slate-800/80 bg-slate-900/70 p-4 sm:p-5 mb-6 backdrop-blur-xl shadow-xl shadow-black/20">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Status Segmented Control */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Status
              </label>
              <div className="flex rounded-xl bg-slate-950/80 p-1 border border-slate-800">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'SOLVED', label: 'Solved' },
                  { key: 'UNSOLVED', label: 'Unsolved' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedStatus(item.key)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-all ${
                      selectedStatus === item.key
                        ? 'bg-gradient-to-r from-sky-500 to-cyan-400 text-slate-950 shadow-md font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Search
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search by title..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/80 pl-9 pr-8 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => setSearchKeyword('')}
                    className="absolute right-3 top-2.5 text-xs text-slate-400 hover:text-slate-200"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Difficulty Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Difficulty
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="">All Difficulties</option>
                {difficulties.map((diff) => (
                  <option key={diff} value={diff} className="bg-slate-900 text-slate-100">
                    {diff.charAt(0) + diff.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Topics Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Topic
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              >
                <option value="">All Topics</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.name} className="bg-slate-900 text-slate-100">
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Problems Table */}
        {loading ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center backdrop-blur-xl">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-cyan-400 border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-slate-300">Loading problems...</p>
          </div>
        ) : displayedProblems.length === 0 ? (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-12 text-center backdrop-blur-xl">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/80 text-slate-400 mb-3">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <p className="text-white font-semibold text-sm">No problems found</p>
            <p className="text-xs text-slate-400 mt-1">
              Try adjusting your search query, status, or filters.
            </p>
            {(selectedStatus !== 'ALL' || searchKeyword || selectedDifficulty || selectedTopic) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus('ALL');
                  setSearchKeyword('');
                  setSelectedDifficulty('');
                  setSelectedTopic('');
                }}
                className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300 underline"
              >
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/70 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-800/80">
                <thead className="bg-slate-950/80">
                  <tr>
                    <th scope="col" className="w-16 px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Title
                    </th>
                    <th scope="col" className="w-28 px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Difficulty
                    </th>
                    <th scope="col" className="px-6 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Topics
                    </th>
                    <th scope="col" className="w-28 px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-transparent">
                  {displayedProblems.map((problem) => {
                    const isSolved = solvedProblemIds.includes(problem.id);
                    return (
                      <tr
                        key={problem.id}
                        className="transition-colors hover:bg-slate-800/50 group"
                      >
                        {/* Status Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {isSolved ? (
                            <span
                              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300"
                              title="Solved"
                            >
                              <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                                <path
                                  fillRule="evenodd"
                                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              <span>Solved</span>
                            </span>
                          ) : (
                            <span
                              className="inline-flex items-center gap-1.5 text-xs text-slate-400"
                              title="Unsolved"
                            >
                              <span className="h-2.5 w-2.5 rounded-full border border-slate-700 bg-slate-900 inline-block" />
                              <span>Unsolved</span>
                            </span>
                          )}
                        </td>

                        {/* Title Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Link
                            to={`/problems/${problem.id}`}
                            className="font-medium text-slate-100 hover:text-cyan-300 text-sm transition-colors"
                          >
                            <span className="text-slate-400 mr-1.5">{problem.id}.</span>
                            <span>{problem.title}</span>
                          </Link>
                        </td>

                        {/* Difficulty Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getDifficultyBadge(problem.difficulty)}
                        </td>

                        {/* Topics Column */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1.5">
                            {problem.topics && problem.topics.length > 0 ? (
                              problem.topics.slice(0, 3).map((topic) => (
                                <span
                                  key={topic.id}
                                  className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-800/80 px-2 py-0.5 text-xs font-medium text-sky-300"
                                >
                                  {topic.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-500">—</span>
                            )}
                            {problem.topics && problem.topics.length > 3 && (
                              <span className="inline-flex items-center rounded-lg border border-slate-700/80 bg-slate-800/80 px-1.5 py-0.5 text-xs font-medium text-sky-300">
                                +{problem.topics.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Action Column */}
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <Link
                            to={`/editor?problemId=${problem.id}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-300 hover:border-cyan-400/60 hover:bg-cyan-500/20 transition-all shadow-sm"
                          >
                            <span>Solve</span>
                            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                              <path
                                fillRule="evenodd"
                                d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                                clipRule="evenodd"
                              />
                            </svg>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default ProblemListPage;
