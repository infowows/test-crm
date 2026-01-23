import React, { useState, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import authUtils from '../utils/authUtils';

const ProtectedRoute = ({ children }) => {
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const authStatus = await authUtils.isAuthenticated();
      setIsAuthenticated(authStatus);
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>; // Có thể thay thế bằng loading component đẹp hơn
  }

  if (!isAuthenticated) {
    localStorage.setItem('returnUrl', location.pathname + location.search);
    return <Navigate to="/" replace />;
  }

  return children;
};

export default ProtectedRoute; 