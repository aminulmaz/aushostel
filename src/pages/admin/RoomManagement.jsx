import React, { useState, useEffect } from 'react';
import {
  Box, Button, Typography, Paper, Grid, TextField, Dialog,
  DialogActions, DialogContent, DialogTitle, CircularProgress,
  List, ListItem, ListItemText, IconButton, Alert
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAuth } from '../../contexts/AuthContext.jsx'; // .jsx added
import { collection, getDocs, doc, query, where } from 'firebase/firestore'; // Removed unneeded imports
import { db } from '../../firebase.js'; // .js added

// This is a simple modal form for adding/editing hostels/rooms
function CrudForm({ open, handleClose, handleSubmit, initialData = {}, type }) {
  const [formData, setFormData] = useState(initialData);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Reset form when initialData changes (e.g., opening modal)
    setFormData(initialData);
  }, [initialData, open]); // Added 'open' to dependency array

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const onFormSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await handleSubmit(formData);
    setLoading(false);
    handleClose();
  };

  return (
    <Dialog open={open} onClose={handleClose}>
      <DialogTitle>{initialData.id ? `Edit ${type}` : `Add New ${type}`}</DialogTitle>
      <Box component="form" onSubmit={onFormSubmit}>
        <DialogContent>
          {type === 'Hostel' && (
            <TextField
              autoFocus
              margin="dense"
              name="name"
              label="Hostel Name"
              type="text"
              fullWidth
              variant="outlined"
              value={formData.name || ''}
              onChange={handleChange}
              required
            />
          )}
          {type === 'Room' && (
            <>
              <TextField
                autoFocus
                margin="dense"
                name="roomNumber"
                label="Room Number"
                type="text"
                fullWidth
                variant="outlined"
                value={formData.roomNumber || ''}
                onChange={handleChange}
                required
              />
              <TextField
                margin="dense"
                name="capacity"
                label="Capacity"
                type="number"
                fullWidth
                variant="outlined"
                value={formData.capacity || ''}
                onChange={handleChange}
                required
              />
            </>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={loading}>
            {loading ? <CircularProgress size={24} /> : 'Save'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}


function RoomManagement() {
  const { currentUser } = useAuth(); // Needed for token
  const [hostels, setHostels] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loadingHostels, setLoadingHostels] = useState(true); // Separate loading states
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [error, setError] = useState('');
  
  const [selectedHostelId, setSelectedHostelId] = useState(null);
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState('Hostel'); // 'Hostel' or 'Room'
  const [modalData, setModalData] = useState({});
  
  // Helper to get auth token
  const getAuthToken = () => currentUser.getIdToken();

  // Fetch all hostels
  const fetchHostels = async () => {
    setLoadingHostels(true);
    try {
      const querySnapshot = await getDocs(collection(db, 'hostels'));
      const hostelList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setHostels(hostelList);
    } catch (err) {
      setError('Failed to fetch hostels.');
    }
    setLoadingHostels(false);
  };
  
  // Fetch rooms for a selected hostel
  const fetchRooms = async (hostelId) => {
    setSelectedHostelId(hostelId);
    setLoadingRooms(true);
    setError(''); // Clear previous errors
    try {
      const roomsQuery = query(collection(db, 'rooms'), where('hostelId', '==', hostelId));
      const querySnapshot = await getDocs(roomsQuery);
      const roomList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRooms(roomList);
    } catch (err) {
      setError('Failed to fetch rooms.');
    }
    setLoadingRooms(false);
  };

  useEffect(() => {
    fetchHostels();
  }, []);

  // --- API Call Handlers ---
  const callApi = async (endpoint, method, body) => {
    const token = await getAuthToken();
    const response = await fetch(endpoint, {
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(body)
    });
    
    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || `Failed to ${method} data`);
    }
    return await response.json();
  };
  
  const handleSave = async (data) => {
    setError('');
    try {
      const endpoint = '/api/rooms/manage';
      // For new Rooms, add hostelId
      const dataToSave = { ...data };
      if (modalType === 'Room' && !dataToSave.id) {
        dataToSave.hostelId = selectedHostelId;
        dataToSave.occupancy = 0;
        dataToSave.occupants = [];
      }

      await callApi(endpoint, data.id ? 'PUT' : 'POST', { type: modalType, data: dataToSave });
      
      // Refresh list
      if (modalType === 'Hostel') {
        fetchHostels();
      } else {
        fetchRooms(selectedHostelId);
      }
    } catch (err) {
      setError(err.message);
    }
  };
  
  const handleDelete = async (type, id, hostelId) => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    setError('');
    try {
      const endpoint = '/api/rooms/manage';
      await callApi(endpoint, 'DELETE', { type, id });
      
      // Refresh list
      if (type === 'Hostel') {
        fetchHostels();
        setRooms([]); // Clear rooms list
        setSelectedHostelId(null);
      } else {
        fetchRooms(hostelId);
      }
    } catch (err) {
      setError(err.message);
    }
  };
  
  // --- Modal Openers ---
  const openAddModal = (type) => {
    setModalType(type);
    setModalData({}); // Start with empty data
    setModalOpen(true);
  };
  
  const openEditModal = (type, data) => {
    setModalType(type);
    setModalData(data);
    setModalOpen(true);
  };


  return (
    <Grid container spacing={2}>
      {error && <Grid item xs={12}><Alert severity="error">{error}</Alert></Grid>}
      
      {/* Hostels Column */}
      <Grid item xs={12} md={5}>
        <Paper sx={{ p: 2, minHeight: 400 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Hostels</Typography>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => openAddModal('Hostel')}
            >
              Add Hostel
            </Button>
          </Box>
          {loadingHostels ? <CircularProgress /> : (
            <List>
              {hostels.map(hostel => (
                <ListItem
                  key={hostel.id}
                  button
                  selected={selectedHostelId === hostel.id}
                  onClick={() => fetchRooms(hostel.id)}
                  secondaryAction={
                    <>
                      <IconButton edge="end" aria-label="edit" onClick={() => openEditModal('Hostel', hostel)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton edge="end" aria-label="delete" onClick={() => handleDelete('Hostel', hostel.id)}>
                        <DeleteIcon />
                      </IconButton>
                    </>
                  }
                >
                  <ListItemText primary={hostel.name} />
                </ListItem>
              ))}
            </List>
          )}
        </Paper>
      </Grid>
      
      {/* Rooms Column */}
      <Grid item xs={12} md={7}>
        <Paper sx={{ p: 2, minHeight: 400 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="h6">Rooms</Typography>
            <Button
              variant="contained"
              size="small"
              startIcon={<AddIcon />}
              onClick={() => openAddModal('Room')}
              disabled={!selectedHostelId}
            >
              Add Room
            </Button>
          </Box>
          
          {!selectedHostelId && <Typography color="textSecondary">Select a hostel to see rooms</Typography>}
          
          {loadingRooms && <CircularProgress />}
          
          {selectedHostelId && !loadingRooms && (
            <List>
              {rooms.map(room => (
                <ListItem
                  key={room.id}
                  secondaryAction={
                    <>
                      <IconButton edge="end" aria-label="edit" onClick={() => openEditModal('Room', room)}>
                        <EditIcon />
                      </IconButton>
                      <IconButton edge="end" aria-label="delete" onClick={() => handleDelete('Room', room.id, room.hostelId)}>
                        <DeleteIcon />
                      </IconButton>
                    </>
                  }
                >
                  <ListItemText
                    primary={`Room ${room.roomNumber}`}
                    secondary={`Capacity: ${room.capacity || 0} | Occupancy: ${room.occupancy || 0}`}
                  />
                </ListItem>
              ))}
            </List>
          )}
        </Paper>
      </Grid>

      <CrudForm
        open={modalOpen}
        handleClose={() => setModalOpen(false)}
        handleSubmit={handleSave}
        initialData={modalData}
        type={modalType}
      />
    </Grid>
  );
}

// This line was already here
export default RoomManagement;