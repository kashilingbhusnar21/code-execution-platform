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
          <span className="inline-flex items-center rounded-md border border-[#3FB950]/30 bg-[#3FB950]/10 px-2 py-0.5 text-xs font-medium text-[#3FB950]">
            Easy
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center rounded-md border border-[#D29922]/30 bg-[#D29922]/10 px-2 py-0.5 text-xs font-medium text-[#D29922]">
            Medium
          </span>
        );
      case 'HARD':
        return (
          <span className="inline-flex items-center rounded-md border border-[#F85149]/30 bg-[#F85149]/10 px-2 py-0.5 text-xs font-medium text-[#F85149]">
            Hard
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-md border border-[#30363D] bg-[#1C2128] px-2 py-0.5 text-xs font-medium text-[#8B949E]">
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
    <div className="min-h-screen bg-[#0D1117] text-[#E6EDF3]">
      {/* Navigation Bar */}
      <Navbar />

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Problem Library Section Header */}
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#E6EDF3] sm:text-3xl">
                Problem Library
              </h1>
              <span className="rounded-md border border-[#30363D] bg-[#161B22] px-2 py-0.5 text-xs font-medium text-[#8B949E]">
                {problems.length} problems
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#58A6FF] tracking-wide">
              Built by Kashiling Bhusnar
            </p>
            <p className="mt-1 text-sm text-[#8B949E]">
              Practice curated DSA problems with live multi-language evaluation
            </p>
          </div>

          {/* Open Code Editor Action Button */}
          <Link
            to="/editor"
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg border border-[#30363D] bg-[#161B22] px-4 py-2 text-xs sm:text-sm font-medium text-[#E6EDF3] shadow-sm hover:border-[#58A6FF] hover:bg-[#1C2128] hover:text-white transition-all group"
          >
            <svg
              className="h-4 w-4 text-[#58A6FF] transition-transform group-hover:scale-110"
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

        {/* DSA Progress Section */}
        {isAuth && userProgress && (
          <DsaProgressCard
            userProgress={userProgress}
            problems={problems}
            attemptingCount={attemptingCount}
          />
        )}

        {/* Filter Section */}
        <section className="rounded-xl border border-[#30363D] bg-[#161B22] p-4 sm:p-5 mb-6 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Status Segmented Control */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-1.5">
                Status
              </label>
              <div className="flex rounded-lg bg-[#0D1117] p-1 border border-[#30363D]">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'SOLVED', label: 'Solved' },
                  { key: 'UNSOLVED', label: 'Unsolved' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedStatus(item.key)}
                    className={`flex-1 rounded-md py-1.5 text-xs font-medium transition-all ${
                      selectedStatus === item.key
                        ? 'bg-[#1C2128] text-[#E6EDF3] border border-[#30363D] shadow-sm font-semibold'
                        : 'text-[#8B949E] hover:text-[#E6EDF3]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-1.5">
                Search
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#8B949E]">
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
                  className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] pl-9 pr-8 py-1.5 text-sm text-[#E6EDF3] placeholder-[#8B949E] focus:border-[#58A6FF] focus:outline-none focus:ring-1 focus:ring-[#58A6FF]"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    onClick={() => setSearchKeyword('')}
                    className="absolute right-2.5 top-2 text-xs text-[#8B949E] hover:text-[#E6EDF3]"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Difficulty Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-1.5">
                Difficulty
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E6EDF3] focus:border-[#58A6FF] focus:outline-none focus:ring-1 focus:ring-[#58A6FF]"
              >
                <option value="">All Difficulties</option>
                {difficulties.map((diff) => (
                  <option key={diff} value={diff} className="bg-[#161B22] text-[#E6EDF3]">
                    {diff.charAt(0) + diff.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Topics Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#8B949E] mb-1.5">
                Topic
              </label>
              <select
                value={selectedTopic}
                onChange={(e) => setSelectedTopic(e.target.value)}
                className="w-full rounded-lg border border-[#30363D] bg-[#0D1117] px-3 py-1.5 text-sm text-[#E6EDF3] focus:border-[#58A6FF] focus:outline-none focus:ring-1 focus:ring-[#58A6FF]"
              >
                <option value="">All Topics</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.name} className="bg-[#161B22] text-[#E6EDF3]">
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Problems Table */}
        {loading ? (
          <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#58A6FF] border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-[#8B949E]">Loading problems...</p>
          </div>
        ) : displayedProblems.length === 0 ? (
          <div className="rounded-xl border border-[#30363D] bg-[#161B22] p-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-[#30363D] bg-[#0D1117] text-[#8B949E] mb-3">
              <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <p className="text-[#E6EDF3] font-medium text-sm">No problems found</p>
            <p className="text-xs text-[#8B949E] mt-1">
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
                className="mt-4 inline-flex items-center gap-1 text-xs text-[#58A6FF] hover:underline"
              >
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#30363D] bg-[#161B22] shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#30363D]">
                <thead className="bg-[#161B22]">
                  <tr>
                    <th scope="col" className="w-16 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                      Status
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                      Title
                    </th>
                    <th scope="col" className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                      Difficulty
                    </th>
                    <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                      Topics
                    </th>
                    <th scope="col" className="w-24 px-4 py-3 text-right text-xs font-semibold uppercase tracking-wider text-[#8B949E]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#30363D]/60 bg-[#161B22]">
                  {displayedProblems.map((problem) => {
                    const isSolved = solvedProblemIds.includes(problem.id);
                    return (
                      <tr
                        key={problem.id}
                        className="transition-colors hover:bg-[#1C2128]/70 group"
                      >
                        {/* Status Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {isSolved ? (
                            <span
                              className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3FB950]/15 text-[#3FB950]"
                              title="Solved"
                            >
                              <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                <path
                                  fillRule="evenodd"
                                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                  clipRule="evenodd"
                                />
                              </svg>
                            </span>
                          ) : (
                            <span
                              className="inline-block h-2 w-2 rounded-full bg-[#30363D]"
                              title="Unsolved"
                            />
                          )}
                        </td>

                        {/* Title Column */}
                        <td className="px-6 py-3.5 whitespace-nowrap">
                          <Link
                            to={`/problems/${problem.id}`}
                            className="text-sm font-medium text-[#E6EDF3] hover:text-[#58A6FF] transition-colors"
                          >
                            <span className="text-[#8B949E] mr-1.5">{problem.id}.</span>
                            <span>{problem.title}</span>
                          </Link>
                        </td>

                        {/* Difficulty Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {getDifficultyBadge(problem.difficulty)}
                        </td>

                        {/* Topics Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1.5">
                            {problem.topics && problem.topics.length > 0 ? (
                              problem.topics.slice(0, 3).map((topic) => (
                                <span
                                  key={topic.id}
                                  className="inline-flex items-center rounded-md border border-[#30363D] bg-[#0D1117] px-2 py-0.5 text-xs text-[#8B949E]"
                                >
                                  {topic.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[#8B949E]/70">—</span>
                            )}
                            {problem.topics && problem.topics.length > 3 && (
                              <span className="inline-flex items-center rounded-md border border-[#30363D] bg-[#0D1117] px-1.5 py-0.5 text-xs text-[#8B949E]">
                                +{problem.topics.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Action Column */}
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          <Link
                            to={`/editor?problemId=${problem.id}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#30363D] bg-[#0D1117] px-2.5 py-1 text-xs font-medium text-[#58A6FF] hover:border-[#58A6FF] hover:bg-[#1C2128] transition-all"
                          >
                            <span>Solve</span>
                            <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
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
