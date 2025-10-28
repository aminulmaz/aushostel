import React, { useState, useEffect } from 'react';
import { DataGrid } from '@mui/x-data-grid';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../../firebase.js';
// --- THIS IS THE FIX ---
// I have added 'Paper' to the import list
import { 
  Box, Button, CircularProgress, Typography, Alert, Chip, Snackbar, Paper 
} from '@mui/material';
// ------------------------
import { useAuth } from '../../contexts/AuthContext.jsx';

function AdminDashboard() { // <-- THIS IS THE APPROVAL PAGE
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const { currentUser, userRole } = useAuth(); 

  const getAuthToken = async () => {
    if (!currentUser) throw new Error("Not authenticated");
    return await currentUser.getIdToken();
  };

  const fetchApplications = async () => {
    setLoading(true);
    setError('');
    
    try {
      let q;
      if (userRole === 'admin' || userRole === 'warden') {
        q = query(collection(db, 'applications'));
      } else {
        throw new Error("Invalid user role for this dashboard.");
      }
      
      const querySnapshot = await getDocs(q);
      const appList = querySnapshot.docs.map(doc => ({ 
        id: doc.id, 
        ...doc.data() 
      }));

      setApplications(appList);

    } catch (err) {
      console.error("Error fetching applications:", err);
      setError(`Failed to fetch applications: ${err.message}`);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (currentUser && userRole) {
      fetchApplications();
    } else {
      setLoading(false); 
    }
  }, [currentUser, userRole]);

  const handleUpdateStatus = async (appId, studentId, newStatus) => {
    setError('');
    try {
      const token = await getAuthToken();
      
      const response = await fetch('/api/applications/updateStatus', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ appId, studentId, newStatus })
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Failed to update status');

      setApplications(prev => 
        prev.map(app => app.id === appId ? { ...app, status: newStatus } : app)
      );
      setSnackbar({ open: true, message: `Application ${newStatus}`, severity: 'success' });
      
    } catch (err) {
      console.error(err);
      setError(err.message);
      setSnackbar({ open: true, message: err.message, severity: 'error' });
    }
  };

  const columns = [
    { field: 'name', headerName: 'Name', width: 200 },
    { field: 'course', headerName: 'Course', width: 150 },
    { 
      field: 'status', 
      headerName: 'Status', 
      width: 150,
      renderCell: (params) => {
        let color = 'default';
        if (params.value === 'Approved') color = 'success';
        if (params.value === 'Allocated') color = 'primary';
        if (params.value === 'Rejected') color = 'error';
        if (params.value === 'Submitted') color = 'warning';
        return <Chip label={params.value} color={color} size="small" variant="outlined" />;
      }
    },
    {
      field: 'actions',
      headerName: 'Actions (Admin Only)', // <-- THIS IS THE APPROVAL ACTION
      width: 300,
      sortable: false,
      renderCell: (params) => {
        const canAct = params.row.status === 'Submitted' && userRole === 'admin';
        return (
          <Box>
            <Button
              variant="contained"
              color="success"
              size="small"
              sx={{ mr: 1 }}
              disabled={!canAct}
              onClick={() => handleUpdateStatus(params.row.id, params.row.studentId, 'Approved')}
            >
              Approve {/* <-- APPROVE BUTTON */}
            </Button>
            <Button
              variant="contained"
              color="error"
              size="small"
              disabled={!canAct}
              onClick={() => handleUpdateStatus(params.row.id, params.row.studentId, 'Rejected')}
            >
              Reject {/* <-- REJECT BUTTON */}
            </Button>
          </Box>
        );
      },
    },
  ];

  if (loading) {
    return <CircularProgress />;
  }

  // This <Paper> component was causing the crash
  return (
    <Paper sx={{ height: 600, width: '100%', p: 2 }}>
      <Typography variant="h5" gutterBottom>Applications</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <DataGrid
        rows={applications}
        columns={columns}
        pageSizeOptions={[10, 25, 50]}
        initialState={{
          pagination: { paginationModel: { pageSize: 10 } },
        }}
        checkboxSelection={false}
        disableRowSelectionOnClick
        loading={loading}
        sx={{ border: 0 }} 
      />
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={() => setSnackbar({ ...snackbar, open: false })} severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Paper>
  );
}

export default AdminDashboard;