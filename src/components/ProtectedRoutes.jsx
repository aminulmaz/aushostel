import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx'; // .jsx added
import AdminLayout from './AdminLayout.jsx'; // .jsx added
import { Box, CircularProgress } from '@mui/material';

// This is a generic "loading" spinner
const FullPageLoader = () => (
  <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
    <CircularProgress />
  </Box>
);

// Protects routes for ANY logged-in user (We aren't using this one, but it's good to have)
export const ProtectedRoute = () => {
  const { currentUser, loading } = useAuth(); // Got 'loading'
  if (loading) return <FullPageLoader />;
  return currentUser ? <Outlet /> : <Navigate to="/login" replace />;
};

// Protects routes for Students only
export const StudentRoute = () => {
  const { currentUser, userRole, loading } = useAuth(); // <-- THE FIX: added 'loading'
  
  if (loading) return <FullPageLoader />; // <-- This will now work
  
  if (!currentUser) return <Navigate to="/login" replace />;
  
  return userRole === 'student' ? <Outlet /> : <Navigate to="/unauthorized" replace />;
};

// Protects routes for Admins/Wardens
export const AdminRoute = () => {
  const { currentUser, userRole, loading } = useAuth(); // <-- THE FIX: added 'loading'
  
  if (loading) return <FullPageLoader />; // <-- This will now work

  if (!currentUser) return <Navigate to="/login" replace />;
  
  return (userRole === 'admin' || userRole === 'warden') ? (
    <AdminLayout>
      <Outlet />
    </AdminLayout>
  ) : (
    <Navigate to="/unauthorized" replace />
  );
};