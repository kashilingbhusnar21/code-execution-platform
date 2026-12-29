import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import Navbar from '../components/Navbar';
import DsaProgressCard from '../components/DsaProgressCard';
import DifficultyBadge from '../components/ui/DifficultyBadge';

const ProblemListPage = () => {
  const [problems, setProblems] = useState([]);
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('ALL'); // 'ALL' | 'SOLVED' | 'UNSOLVED'
  const [userProgress, setUserProgress] = useState(null);
  const [attemptingCount, setAttemptingCount] = useState(0);
  const topicsRef = useRef([]);
  const isAuth = api.isAuthenticated();

  const difficulties = ['EASY', 'MEDIUM', 'HARD'];

  useEffect(() => {
    topicsRef.current = topics;
  }, [topics]);

  useEffect(() => {
    fetchTopics();
    if (isAuth) {
      fetchProgress();
    }
  }, []);

  // Single debounced data loader (prevents double mount fetch and per-keystroke requests).
  useEffect(() => {
    let active = true;
    const trimmedKeyword = searchKeyword.trim();
    const delayMs = trimmedKeyword ? 250 : 0;

    const timerId = setTimeout(async () => {
      try {
        setLoading(true);
        let data;

        if (trimmedKeyword) {
          // Backend /search only accepts keyword, so narrow active difficulty/topic client-side.
          data = await api.searchProblems(trimmedKeyword);
          if (selectedDifficulty) {
            data = data.filter((p) => p.difficulty === selectedDifficulty);
          }
          if (selectedTopicId) {
            data = data.filter((p) =>
              Array.isArray(p.topics) && p.topics.some((t) => String(t.id) === selectedTopicId)
            );
          }
        } else if (selectedDifficulty && selectedTopicId) {
          data = await api.filterProblems(selectedDifficulty, Number(selectedTopicId));
        } else if (selectedDifficulty) {
          data = await api.getProblemsByDifficulty(selectedDifficulty);
        } else if (selectedTopicId) {
          const matchedTopic = topicsRef.current.find((t) => String(t.id) === selectedTopicId);
          if (matchedTopic) {
            data = await api.getProblemsByTopic(encodeURIComponent(matchedTopic.name));
          } else {
            const all = await api.getAllProblems();
            data = all.filter((p) =>
              Array.isArray(p.topics) && p.topics.some((t) => String(t.id) === selectedTopicId)
            );
          }
        } else {
          data = await api.getAllProblems();
        }

        if (active) {
          setProblems(Array.isArray(data) ? data : []);
        }
      } catch (error) {
        console.error('Error loading problems:', error);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }, delayMs);

    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, [searchKeyword, selectedDifficulty, selectedTopicId]);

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

  const getDifficultyBadge = (difficulty) => <DifficultyBadge difficulty={difficulty} />;

  const solvedProblemIds = userProgress?.solvedProblemIds || [];

  const displayedProblems = problems.filter((problem) => {
    const isSolved = solvedProblemIds.includes(problem.id);
    if (selectedStatus === 'SOLVED') return isSolved;
    if (selectedStatus === 'UNSOLVED') return !isSolved;
    return true;
  });

  return (
    <div className="ca-light min-h-screen bg-[#F6F7F9] text-[#111827]">
      {/* Navigation Bar */}
      <Navbar />

      {/* Main Content Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Problem Library Section Header */}
        <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
                Problem Library
              </h1>
              <span className="rounded-full border border-[#E4E7EC] bg-white px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#4B5563]">
                {problems.length} problems
              </span>
            </div>
            <p className="mt-1 text-sm text-[#4B5563]">
              Practice curated DSA problems with live multi-language evaluation
            </p>
          </div>

          {/* Open Code Editor Action Button */}
          <Link
            to="/editor"
            className="self-start sm:self-auto inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#0D645E] transition-colors"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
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
        <section className="rounded-xl border border-[#E4E7EC] bg-white p-4 mb-5 shadow-sm">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Status Segmented Control */}
            <div>
              <span id="problem-status-label" className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
                Status
              </span>
              <div role="group" aria-labelledby="problem-status-label" className="flex rounded-lg bg-[#F1F3F6] p-1 border border-[#E4E7EC]">
                {[
                  { key: 'ALL', label: 'All' },
                  { key: 'SOLVED', label: 'Solved' },
                  { key: 'UNSOLVED', label: 'Unsolved' },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSelectedStatus(item.key)}
                    className={`flex-1 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      selectedStatus === item.key
                        ? 'bg-white text-[#0F766E] shadow-sm'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div>
              <label htmlFor="problem-search-input" className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
                Search
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#6B7280]">
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z"
                      clipRule="evenodd"
                    />
                  </svg>
                </span>
                <input
                  id="problem-search-input"
                  type="text"
                  placeholder="Search by title..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="w-full rounded-lg border border-[#CBD2DC] bg-white pl-9 pr-8 py-2 text-sm text-[#111827] placeholder-[#6B7280] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                />
                {searchKeyword && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchKeyword('')}
                    className="absolute right-3 top-2.5 text-xs text-[#6B7280] hover:text-[#111827]"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Difficulty Filter */}
            <div>
              <label htmlFor="problem-difficulty-select" className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
                Difficulty
              </label>
              <select
                id="problem-difficulty-select"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              >
                <option value="">All Difficulties</option>
                {difficulties.map((diff) => (
                  <option key={diff} value={diff}>
                    {diff.charAt(0) + diff.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            {/* Topics Filter */}
            <div>
              <label htmlFor="problem-topic-select" className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1.5">
                Topic
              </label>
              <select
                id="problem-topic-select"
                value={selectedTopicId}
                onChange={(e) => setSelectedTopicId(e.target.value)}
                className="w-full rounded-lg border border-[#CBD2DC] bg-white px-3.5 py-2 text-sm text-[#111827] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
              >
                <option value="">All Topics</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={String(topic.id)}>
                    {topic.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        {/* Problems Table */}
        {loading ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="inline-block animate-spin rounded-full h-7 w-7 border-2 border-[#0F766E] border-t-transparent" />
            <p className="mt-3 text-xs font-medium text-[#4B5563]">Loading problems...</p>
          </div>
        ) : displayedProblems.length === 0 ? (
          <div className="rounded-xl border border-[#E4E7EC] bg-white p-12 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-[#E4E7EC] bg-[#F1F3F6] text-[#6B7280] mb-3">
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <p className="text-[#111827] font-semibold text-sm">No problems found</p>
            <p className="text-xs text-[#6B7280] mt-1">
              Try adjusting your search query, status, or filters.
            </p>
            {(selectedStatus !== 'ALL' || searchKeyword || selectedDifficulty || selectedTopicId) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedStatus('ALL');
                  setSearchKeyword('');
                  setSelectedDifficulty('');
                  setSelectedTopicId('');
                }}
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#0D645E] underline"
              >
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#E4E7EC]">
                <thead className="bg-[#F1F3F6]">
                  <tr>
                    <th scope="col" className="w-24 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                      Status
                    </th>
                    <th scope="col" className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                      Title
                    </th>
                    <th scope="col" className="w-28 px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                      Difficulty
                    </th>
                    <th scope="col" className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                      Topics
                    </th>
                    <th scope="col" className="w-28 px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E7EC] bg-white">
                  {displayedProblems.map((problem) => {
                    const isSolved = solvedProblemIds.includes(problem.id);
                    return (
                      <tr
                        key={problem.id}
                        className="transition-colors hover:bg-[#F6F7F9] group"
                      >
                        <td className="px-5 py-3 whitespace-nowrap">
                          {isSolved ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                              title="Solved"
                            >
                              <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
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
                              className="inline-flex items-center gap-1.5 text-xs text-[#6B7280]"
                              title="Unsolved"
                            >
                              <span className="h-2 w-2 rounded-full border border-[#CBD2DC] bg-white inline-block" />
                              <span>Todo</span>
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-3 whitespace-nowrap">
                          <Link
                            to={`/problems/${problem.id}`}
                            className="font-medium text-[#111827] hover:text-[#0F766E] text-sm transition-colors"
                          >
                            <span className="tabular-nums text-[#6B7280] mr-1.5">{problem.id}.</span>
                            <span>{problem.title}</span>
                          </Link>
                        </td>

                        <td className="px-5 py-3 whitespace-nowrap">
                          {getDifficultyBadge(problem.difficulty)}
                        </td>

                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="flex flex-wrap gap-1.5">
                            {problem.topics && problem.topics.length > 0 ? (
                              problem.topics.slice(0, 3).map((topic) => (
                                <span
                                  key={topic.id}
                                  className="inline-flex items-center rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-2 py-0.5 text-[11px] font-medium text-[#4B5563]"
                                >
                                  {topic.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-[#6B7280]">—</span>
                            )}
                            {problem.topics && problem.topics.length > 3 && (
                              <span className="inline-flex items-center rounded-md border border-[#E4E7EC] bg-[#F1F3F6] px-1.5 py-0.5 text-[11px] font-medium text-[#4B5563]">
                                +{problem.topics.length - 3}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="px-5 py-3 whitespace-nowrap text-right">
                          <Link
                            to={`/editor?problemId=${problem.id}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#99F6E4] bg-[#F0FDFA] px-3 py-1 text-xs font-semibold text-[#0F766E] hover:bg-[#0F766E] hover:text-white transition-colors"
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
