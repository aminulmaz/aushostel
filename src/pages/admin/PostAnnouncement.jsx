import React, { useState } from 'react';
import {
  Box, Button, Typography, Paper, TextField,
  CircularProgress, Alert, Snackbar
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext.jsx'; // .jsx added

function PostAnnouncement() {
  const { currentUser } = useAuth();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '' });

  const getAuthToken = () => currentUser.getIdToken();
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    
    try {
      const token = await getAuthToken();
      const response = await fetch('/api/announcements/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, content })
      });
      
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      
      setSnackbar({ open: true, message: 'Announcement posted successfully!' });
      setTitle('');
      setContent('');

    } catch (err) {
      setError(err.message);
    }
    setLoading(false);
  };

  return (
    <Paper sx={{ p: 4, maxWidth: 700, margin: 'auto' }}>
      <Typography variant="h5" gutterBottom>Post New Announcement</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      
      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          label="Title"
          fullWidth
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          sx={{ mb: 2 }}
        />
        <TextField
          label="Content"
          fullWidth
          required
          multiline
          rows={6}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          sx={{ mb: 3 }}
        />
        <Button
          type="submit"
          variant="contained"
          color="primary"
          fullWidth
          disabled={loading}
        >
          {loading ? <CircularProgress size={24} /> : 'Post Announcement'}
        </Button>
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

// THIS WAS THE MISSING LINE
export default PostAnnouncement;