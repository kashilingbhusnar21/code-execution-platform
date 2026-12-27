import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api } from '../services/api';

const AdminRoute = ({ children }) => {
  const location = useLocation();
  if (!api.isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  const user = api.getUser();
  if (user?.role !== 'ADMIN') {
    return <Navigate to="/home" replace />;
  }
  return children;
};

export default AdminRoute;
