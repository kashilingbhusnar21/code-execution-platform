import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import EditorPage from './pages/EditorPage';
import ProblemListPage from './pages/ProblemListPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import CompaniesPage from './pages/CompaniesPage';
import CompanyDetailPage from './pages/CompanyDetailPage';
import PatternsPage from './pages/PatternsPage';
import PatternDetailPage from './pages/PatternDetailPage';
import LeaderboardPage from './pages/LeaderboardPage';
import MockTestsPage from './pages/MockTestsPage';
import MockAttemptPage from './pages/MockAttemptPage';
import MockScorecardPage from './pages/MockScorecardPage';
import AdminPage from './pages/AdminPage';
import ProtectedRoute from './routes/ProtectedRoute';
import AdminRoute from './routes/AdminRoute';
import { api } from './services/api';

/**
 * RootRoute - When user opens (/):
 * - If not authenticated: shows the public Landing Page.
 * - If authenticated: opens the personal Developer Dashboard (/home).
 */
const RootRoute = () => {
  return api.isAuthenticated() ? <Navigate to="/home" replace /> : <LandingPage />;
};

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<RootRoute />}
        />
        <Route
          path="/login"
          element={<LoginPage />}
        />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/problems"
          element={<ProblemListPage />}
        />
        <Route
          path="/problems/:id"
          element={<ProblemDetailPage />}
        />
        <Route
          path="/companies"
          element={<CompaniesPage />}
        />
        <Route
          path="/companies/:slug"
          element={<CompanyDetailPage />}
        />
        <Route
          path="/patterns"
          element={<PatternsPage />}
        />
        <Route
          path="/patterns/:slug"
          element={<PatternDetailPage />}
        />
        <Route
          path="/leaderboard"
          element={<LeaderboardPage />}
        />
        <Route
          path="/mock-tests"
          element={<MockTestsPage />}
        />
        <Route
          path="/mock-tests/attempts/:attemptId"
          element={
            <ProtectedRoute>
              <MockAttemptPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mock-tests/attempts/:attemptId/scorecard"
          element={
            <ProtectedRoute>
              <MockScorecardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminPage />
            </AdminRoute>
          }
        />
        <Route
          path="/editor"
          element={
            <ProtectedRoute>
              <EditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={<RootRoute />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
