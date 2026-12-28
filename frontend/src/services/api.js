import axios from 'axios';

// Uses Vite proxy in vite.config.js → http://localhost:8080
const API_BASE_URL = '/api';
const AUTH_BASE_URL = '/auth';

// Get JWT token from localStorage
const getToken = () => localStorage.getItem('token');

// Create axios instance with auth header
const axiosWithAuth = axios.create();

axiosWithAuth.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  // Auth endpoints
  sendRegistrationOtp: async (username, email, password, confirmPassword) => {
    const response = await axios.post(`${AUTH_BASE_URL}/register/send-otp`, {
      username,
      email,
      password,
      confirmPassword,
    });
    return response.data;
  },

  register: async (username, email, password, confirmPassword, otp) => {
    const response = await axios.post(`${AUTH_BASE_URL}/register`, {
      username,
      email,
      password,
      confirmPassword,
      otp,
    });
    return response.data;
  },

  login: async (email, password) => {
    const response = await axios.post(`${AUTH_BASE_URL}/login`, {
      email,
      password,
    });
    return response.data;
  },

  forgotPassword: async (email) => {
    const response = await axios.post(`${AUTH_BASE_URL}/forgot-password`, {
      email,
    });
    return response.data;
  },

  resetPassword: async (email, code, newPassword, confirmPassword) => {
    const response = await axios.post(`${AUTH_BASE_URL}/reset-password`, {
      email,
      code,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  saveAuth: (token, user) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated: () => !!getToken(),

  getUserInfo: async () => {
    const response = await axiosWithAuth.get(`${AUTH_BASE_URL}/me`);
    return response.data;
  },

  // Code execution endpoints (protected)
  runCode: async (code, language, input, problemId) => {
    const payload = {
      code,
      language,
      input: input || '',
    };
    if (problemId) {
      payload.problemId = problemId;
    }
    const response = await axiosWithAuth.post(`${API_BASE_URL}/code/run`, payload);
    return response.data;
  },

  submitCode: async (code, language, problemId) => {
    const response = await axiosWithAuth.post(`${API_BASE_URL}/code/submit`, {
      code,
      language,
      problemId,
    });
    return response.data;
  },

  getHistory: async (problemId) => {
    const url = problemId ? `${API_BASE_URL}/code/history?problemId=${problemId}` : `${API_BASE_URL}/code/history`;
    const response = await axiosWithAuth.get(url);
    return response.data;
  },

  getCodeById: async (id) => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/code/${id}`);
    return response.data;
  },

  getSubmissionStatus: async (id) => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/code/status/${id}`);
    return response.data;
  },

  streamSubmissionStatus: (id) => {
    const token = getToken();
    const query = token ? `?token=${encodeURIComponent(token)}` : '';
    return new EventSource(`${API_BASE_URL}/code/stream/${id}${query}`);
  },

  // Problem endpoints
  getAllProblems: async () => {
    const response = await axios.get(`${API_BASE_URL}/problems`);
    return response.data;
  },

  getProblemById: async (id) => {
    const response = await axios.get(`${API_BASE_URL}/problems/${id}`);
    return response.data;
  },

  getProblemsByDifficulty: async (difficulty) => {
    const response = await axios.get(`${API_BASE_URL}/problems/difficulty/${difficulty}`);
    return response.data;
  },

  getProblemsByTopic: async (topicName) => {
    const response = await axios.get(`${API_BASE_URL}/problems/topic/${topicName}`);
    return response.data;
  },

  searchProblems: async (keyword) => {
    const response = await axios.get(`${API_BASE_URL}/problems/search`, {
      params: { keyword }
    });
    return response.data;
  },

  filterProblems: async (difficulty, topicId) => {
    const response = await axios.get(`${API_BASE_URL}/problems/filter`, {
      params: { difficulty, topicId }
    });
    return response.data;
  },

  getAllTopics: async () => {
    const response = await axios.get(`${API_BASE_URL}/problems/topics/all`);
    return response.data;
  },

  getUserProgress: async () => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/problems/progress`);
    return response.data;
  },

  // Company-wise preparation endpoints
  getAllCompanies: async () => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/companies`);
    return response.data;
  },

  getCompanyProblems: async (slug) => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/companies/${encodeURIComponent(slug)}/problems`);
    return response.data;
  },

  getMostAskedProblems: async (limit = 6) => {
    const response = await axios.get(`${API_BASE_URL}/companies/most-asked`, {
      params: { limit },
    });
    return response.data;
  },

  // Pattern-wise preparation & 6-week plan endpoint
  getAllPatterns: async () => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/patterns`);
    return response.data;
  },

  // Student-wise leaderboard (monthly | all)
  getLeaderboard: async (period = 'monthly') => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/leaderboard`, {
      params: { period },
    });
    return response.data;
  },

  // Admin control endpoints (ADMIN role enforced on backend)
  getAdminOverview: async () => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/admin/overview`);
    return response.data;
  },

  getAdminUsers: async (search = '') => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/admin/users`, {
      params: search ? { search } : {},
    });
    return response.data;
  },

  getAdminSubmissions: async ({ status = '', language = '', limit = 100 } = {}) => {
    const params = { limit };
    if (status) params.status = status;
    if (language) params.language = language;
    const response = await axiosWithAuth.get(`${API_BASE_URL}/admin/submissions`, { params });
    return response.data;
  },

  getAdminProblemHealth: async () => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/admin/problems/health`);
    return response.data;
  },

  deleteAdminUser: async (userId) => {
    const response = await axiosWithAuth.delete(`${API_BASE_URL}/admin/users/${encodeURIComponent(userId)}`);
    return response.data;
  },

  // Mock placement test endpoints
  getMockTests: async () => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/mock-tests`);
    return response.data;
  },

  getMockTestLeaderboard: async (slug) => {
    const client = api.isAuthenticated() ? axiosWithAuth : axios;
    const response = await client.get(`${API_BASE_URL}/mock-tests/${encodeURIComponent(slug)}/leaderboard`);
    return response.data;
  },

  startMockTest: async (slug) => {
    const response = await axiosWithAuth.post(`${API_BASE_URL}/mock-tests/${encodeURIComponent(slug)}/start`);
    return response.data;
  },

  getMockAttempt: async (attemptId) => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/mock-tests/attempts/${encodeURIComponent(attemptId)}`);
    return response.data;
  },

  saveMockProgress: async (attemptId, answers, tabSwitches) => {
    const response = await axiosWithAuth.put(`${API_BASE_URL}/mock-tests/attempts/${encodeURIComponent(attemptId)}/progress`, {
      answers,
      tabSwitches,
    });
    return response.data;
  },

  submitMockTest: async (attemptId, answers, tabSwitches) => {
    const response = await axiosWithAuth.post(`${API_BASE_URL}/mock-tests/attempts/${encodeURIComponent(attemptId)}/submit`, {
      answers,
      tabSwitches,
    });
    return response.data;
  },

  getMockScorecard: async (attemptId) => {
    const response = await axiosWithAuth.get(`${API_BASE_URL}/mock-tests/attempts/${encodeURIComponent(attemptId)}/scorecard`);
    return response.data;
  },
};