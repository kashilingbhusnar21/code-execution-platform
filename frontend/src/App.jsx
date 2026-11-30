import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import EditorPage from './pages/EditorPage';
import ProblemListPage from './pages/ProblemListPage';
import ProblemDetailPage from './pages/ProblemDetailPage';
import ProtectedRoute from './routes/ProtectedRoute';
import { api } from './services/api';

/**
 * RootRoute - When user opens localhost:3000 (/):
 * - If not authenticated: opens /login immediately.
 * - If authenticated: redirects to the DSA Problem Library (/problems).
 */
const RootRoute = () => {
  return <Navigate to={api.isAuthenticated() ? '/problems' : '/login'} replace />;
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
