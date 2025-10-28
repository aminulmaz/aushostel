import React from 'react';
import { AppBar, Toolbar, Typography, Button, Box, Container } from '@mui/material';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase.js';
import { useNavigate, Outlet } from 'react-router-dom';
import SchoolIcon from '@mui/icons-material/School';

function StudentLayout() {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  return (
    <Box sx={{ flexGrow: 1 }}>
      {/* This is the top navigation bar */}
      <AppBar position="static" elevation={0} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
        <Toolbar>
          <SchoolIcon sx={{ mr: 1, color: 'primary.main' }} />
          <Typography 
            variant="h6" 
            component="div" 
            sx={{ flexGrow: 1, color: 'text.primary', fontWeight: 600 }}
          >
            Hostel Portal
          </Typography>
          <Button 
            variant="outlined" 
            color="error" 
            onClick={handleLogout}
          >
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      {/* This Box contains the page content with the grey background */}
      <Box 
        component="main" 
        sx={{ 
          minHeight: 'calc(100vh - 65px)', // Full height minus app bar
          bgcolor: 'background.default', 
          py: 4 
        }}
      >
        <Container maxWidth="md">
          {/* All student pages (Dashboard, Apply) will render here */}
          <Outlet /> 
        </Container>
      </Box>
    </Box>
  );
}

export default StudentLayout;