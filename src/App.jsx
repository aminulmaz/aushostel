import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext.jsx';
import {
  ThemeProvider, createTheme, CssBaseline, Box, CircularProgress, Typography
} from '@mui/material';
import { blue, deepPurple, grey } from '@mui/material/colors'; // Import more colors

// --- NEW! MORE VISUALLY ATTRACTIVE THEME ---
const attractiveTheme = createTheme({
  palette: {
    mode: 'light',
    primary: {
      main: blue[700], // A slightly richer blue
      light: blue[500],
      dark: blue[900],
    },
    secondary: {
      main: deepPurple[500], // A vibrant purple accent
      light: deepPurple[300],
      dark: deepPurple[700],
    },
    background: {
      default: grey[100], // Softer grey background
      paper: '#FFFFFF',
    },
    text: {
      primary: grey[900], // Darker text for contrast
      secondary: grey[700],
    },
    divider: grey[300],
  },
  shape: {
    borderRadius: 12, // More rounded corners
  },
  typography: {
    fontFamily: '"Poppins", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', // A slightly more stylized font
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 500 },
  },
  // More pronounced shadows for depth
  shadows: [
    'none',
    '0px 2px 4px -1px rgba(0,0,0,0.06), 0px 4px 5px 0px rgba(0,0,0,0.04), 0px 1px 10px 0px rgba(0,0,0,0.03)', // Softer default shadow (elevation 1)
    '0px 3px 5px -1px rgba(0,0,0,0.07), 0px 5px 8px 0px rgba(0,0,0,0.05), 0px 1px 14px 0px rgba(0,0,0,0.04)', // elevation 2
    // ... add more if needed, MUI defines up to 24 levels
  ],
  // Component Overrides for a more Attractive Look
  components: {
    // --- Re-enable Ripple for feedback ---
    MuiButtonBase: {
      defaultProps: {
        // disableRipple: false, // Ripple is enabled by default
      },
    },
    // --- Styled Buttons ---
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          textTransform: 'none',
          fontWeight: 600,
          padding: '8px 20px', // Slightly larger buttons
          transition: 'transform 0.15s ease-in-out, box-shadow 0.15s ease-in-out', // Subtle hover effect
          '&:hover': {
            transform: 'translateY(-1px)', // Slight lift on hover
            boxShadow: '0px 4px 10px rgba(0, 0, 0, 0.1)',
          },
        },
        containedPrimary: { // Style primary buttons
           background: `linear-gradient(45deg, ${blue[600]} 30%, ${blue[800]} 90%)`,
           color: '#fff',
           '&:hover': {
             background: `linear-gradient(45deg, ${blue[700]} 30%, ${blue[900]} 90%)`,
           }
        }
      },
    },
    // --- Styled Paper/Cards ---
    MuiPaper: {
      defaultProps: {
        elevation: 2, // Use a slightly stronger default shadow
      },
      styleOverrides: {
        root: {
          // background: 'linear-gradient(to bottom, #ffffff, #f9f9f9)', // Subtle gradient background (optional)
        },
      },
    },
    MuiCard: {
       defaultProps: {
        elevation: 2,
      },
       styleOverrides: {
        root: {
           transition: 'box-shadow 0.3s ease-in-out, transform 0.2s ease-in-out',
           '&:hover': {
             transform: 'translateY(-3px)',
             boxShadow: '0px 8px 16px rgba(0, 0, 0, 0.1)', // More shadow on hover
           }
        },
      },
    },
    // --- Styled Forms ---
    MuiTextField: { defaultProps: { variant: 'outlined' } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: '#FFFFFF', // White background for better contrast
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: blue[500],
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': { // Focused border color
             borderColor: blue[700],
             borderWidth: '1px',
          }
        },
        notchedOutline: {
          borderColor: grey[300], // Default border
        },
      },
    },
    // --- Styled AppBar (Top Nav) ---
    MuiAppBar: {
      styleOverrides: {
        root: ({ theme }) => ({ // Use theme object for gradient
          background: `linear-gradient(90deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.light} 100%)`,
          color: '#FFFFFF', // White text on gradient
          boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.15)', // Add shadow to app bar
        }),
      },
    },
    // --- Styled Sidebar Drawer (Admin) ---
     MuiDrawer: {
        styleOverrides: {
          paper: {
             backgroundColor: '#FFFFFF', // Clean white sidebar
             borderRight: `1px solid ${grey[300]}`,
          }
        }
     }
  },
});
// --- END OF THEME ---


// --- Import Layouts and Pages ---
import StudentLayout from './components/StudentLayout.jsx';
import { StudentRoute, AdminRoute } from './components/ProtectedRoutes.jsx';
import LoginPage from './pages/Login.jsx';
import StudentDashboard from './pages/student/StudentDashboard.jsx';
import ApplicationForm from './pages/student/ApplicationForm.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import RoomManagement from './pages/admin/RoomManagement.jsx';
import AllocationPage from './pages/admin/AllocationPage.jsx';
import PostAnnouncement from './pages/admin/PostAnnouncement.jsx';
import PaymentPage from './pages/student/PaymentPage.jsx';

// ... (HomeRedirect, UnauthorizedPage, NotFoundPage functions are unchanged) ...
function HomeRedirect() {
  const { userRole, loading } = useAuth();
  if (loading) {
     return <Box display="flex" justifyContent="center" alignItems="center" height="100vh"><CircularProgress /></Box>;
  }
  if (userRole === 'student') {
    return <Navigate to="/student/dashboard" replace />;
  }
  if (userRole === 'admin' || userRole === 'warden') {
    return <Navigate to="/admin/dashboard" replace />;
  }
  return <Navigate to="/login" replace />;
}
function UnauthorizedPage() {
  return (
    <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
      <Typography variant="h4">403 | Unauthorized</Typography>
    </Box>
  );
}
function NotFoundPage() {
   return (
    <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
      <Typography variant="h4">404 | Page Not Found</Typography>
    </Box>
  );
}
// ... (End of helper functions) ...


function App() {
  return (
    <ThemeProvider theme={attractiveTheme}> {/* <-- USE THE NEW THEME */}
      <CssBaseline /> {/* Applies background color and font */}
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeRedirect />} />

            {/* Student routes use StudentLayout */}
            <Route element={<StudentRoute />}>
              <Route element={<StudentLayout />}>
                <Route path="/student/dashboard" element={<StudentDashboard />} />
                <Route path="/student/apply" element={<ApplicationForm />} />
                <Route path="/student/payment" element={<PaymentPage />} />
              </Route>
            </Route>

            {/* Admin routes use AdminLayout (via AdminRoute) */}
            <Route element={<AdminRoute />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/rooms" element={<RoomManagement />} />
              <Route path="/admin/allocate" element={<AllocationPage />} />
              <Route path="/admin/announce" element={<PostAnnouncement />} />
            </Route>

            <Route path="/unauthorized" element={<UnauthorizedPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;