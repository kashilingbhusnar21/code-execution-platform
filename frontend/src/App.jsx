import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import EditorPage from './pages/EditorPage';
import ProblemListPage from './pages/ProblemListPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import ProtectedRoute from './routes/ProtectedRoute';
import { api } from './services/api';

/**
 * RootRoute - When user opens localhost:3000 (/):
 * - If not authenticated: opens /login immediately.
 * - If authenticated: opens the personal Developer Dashboard (/home).
 */
const RootRoute = () => {
  return <Navigate to={api.isAuthenticated() ? '/home' : '/login'} replace />;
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
