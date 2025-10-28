import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Paper, Grid, CircularProgress,
  FormControl, InputLabel, Select, MenuItem, Alert, Snackbar
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';

function AllocationPage() {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });
  
  // Data lists
  const [approvedStudents, setApprovedStudents] = useState([]);
  const [hostels, setHostels] = useState([]);
  const [availableRooms, setAvailableRooms] = useState([]);
  
  // Form state
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedHostel, setSelectedHostel] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  
  const getAuthToken = () => currentUser.getIdToken();

  // --- Data Fetching ---
  const fetchApprovedStudents = async () => {
    try {
      const q = query(collection(db, 'applications'), where('status', '==', 'Approved'));
      const querySnapshot = await getDocs(q);
      setApprovedStudents(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) { console.error(err); setError('Failed to fetch students'); }
  };
  
  const fetchHostels = async () => {
    try {
      const q = query(collection(db, 'hostels'));
      const querySnapshot = await getDocs(q);
      setHostels(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) { console.error(err); setError('Failed to fetch hostels'); }
  };
  
  const fetchAvailableRooms = async (hostelId) => {
    setSelectedRoom('');
    setAvailableRooms([]);
    try {
      const q = query(
        collection(db, 'rooms'),
        where('hostelId', '==', hostelId)
        // We fetch all rooms and filter client-side, or use <
        // where('occupancy', '<', 'capacity') // Firestore doesn't support inequality on different fields
      );
      const querySnapshot = await getDocs(q);
      const rooms = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      
      // Filter in code since Firestore can't compare two fields
      const available = rooms.filter(room => room.occupancy < room.capacity);
      setAvailableRooms(available);
      
    } catch (err) { console.error(err); setError('Failed to fetch rooms'); }
  };

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchApprovedStudents(), fetchHostels()]).then(() => {
      setLoading(false);
    });
  }, []);

  // --- Handlers ---
  const handleHostelChange = (e) => {
    const hostelId = e.target.value;
    setSelectedHostel(hostelId);
    fetchAvailableRooms(hostelId);
  };
  
  const handleAllocate = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const token = await getAuthToken();
      const response = await fetch('/api/rooms/allocate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          userId: selectedStudent, // This is the student's UID
          appId: selectedStudent, // The application ID is also the UID
          roomId: selectedRoom
        })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      
      setSnackbar({ open: true, message: 'Room allocated successfully!' });
      
      // Reset form and refresh lists
      setSelectedStudent('');
      setSelectedHostel('');
      setSelectedRoom('');
      setAvailableRooms([]);
      fetchApprovedStudents();

    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <Paper sx={{ p: 4 }}>
      <Typography variant="h5" gutterBottom>Room Allocation</Typography>
      {loading && <CircularProgress />}
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <Box component="form" onSubmit={handleAllocate}>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <FormControl fullWidth required>
              <InputLabel>Approved Student</InputLabel>
              <Select
                value={selectedStudent}
                label="Approved Student"
                onChange={(e) => setSelectedStudent(e.target.value)}
              >
                {approvedStudents.length === 0 && <MenuItem disabled>No approved students</MenuItem>}
                {approvedStudents.map(student => (
                  <MenuItem key={student.id} value={student.id}>{student.name} ({student.email})</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required>
              <InputLabel>Hostel</InputLabel>
              <Select
                value={selectedHostel}
                label="Hostel"
                onChange={handleHostelChange}
              >
                {hostels.map(hostel => (
                  <MenuItem key={hostel.id} value={hostel.id}>{hostel.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth required disabled={!selectedHostel}>
              <InputLabel>Available Room</InputLabel>
              <Select
                value={selectedRoom}
                label="Available Room"
                onChange={(e) => setSelectedRoom(e.target.value)}
              >
                {availableRooms.length === 0 && <MenuItem disabled>No available rooms</MenuItem>}
                {availableRooms.map(room => (
                  <MenuItem key={room.id} value={room.id}>
                    Room {room.roomNumber} ({room.occupancy} / {room.capacity})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          
          <Grid item xs={12}>
            <Button
              type="submit"
              variant="contained"
              color="primary"
              fullWidth
              disabled={loading || !selectedStudent || !selectedRoom}
            >
              {loading ? <CircularProgress size={24} /> : 'Allocate Room'}
            </Button>
          </Grid>
        </Grid>
      </Box>
      
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        message={snackbar.message}
      />
    </Paper>
  );
}

export default AllocationPage;