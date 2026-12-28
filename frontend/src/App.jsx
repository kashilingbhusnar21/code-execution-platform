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
          element={
            <ProtectedRoute>
              <ProblemListPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/problems/:id"
          element={
            <ProtectedRoute>
              <ProblemDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies"
          element={
            <ProtectedRoute>
              <CompaniesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/companies/:slug"
          element={
            <ProtectedRoute>
              <CompanyDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patterns"
          element={
            <ProtectedRoute>
              <PatternsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/patterns/:slug"
          element={
            <ProtectedRoute>
              <PatternDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <ProtectedRoute>
              <LeaderboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/mock-tests"
          element={
            <ProtectedRoute>
              <MockTestsPage />
            </ProtectedRoute>
          }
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
