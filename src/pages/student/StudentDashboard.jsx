import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx'; // .jsx added
import { doc, getDoc, collection, query, getDocs, orderBy } from 'firebase/firestore';
import { db } from '../../firebase.js'; // .js added
import {
  Container, Typography, Paper, Box, CircularProgress,
  Card, CardContent, Button, Divider, Alert
} from '@mui/material';
import { Link } from 'react-router-dom';

// Student's view of their application status
function ApplicationStatus({ appData }) {
  if (!appData) {
    return (
      <Box>
        <Typography variant="h6" gutterBottom>Application Status</Typography>
        <Alert severity="info" action={
          <Button component={Link} to="/student/apply" variant="contained" size="small">
            Apply Now
          </Button>
        }>
          You have not submitted an application yet.
        </Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Application Status</Typography>
      {appData.status === 'Allocated' && (
        <Alert severity="success">
          Congratulations! You have been allocated a room. See details below.
        </Alert>
      )}
      {appData.status === 'Approved' && (
        <Alert severity="info">
          Your application is approved! Room allocation is in progress.
        </Alert>
      )}
      {appData.status === 'Submitted' && (
        <Alert severity="warning">
          Your application has been submitted and is pending review.
        </Alert>
      )}
       {appData.status === 'Rejected' && (
        <Alert severity="error">
          We regret to inform you that your application has been rejected.
        </Alert>
      )}
    </Box>
  );
}

// Student's view of their room details
function RoomDetails({ userData }) {
  if (!userData?.roomDetails) {
    return null; // Don't show if no room is allocated
  }
  
  return (
    <Box mt={4}>
      <Typography variant="h6" gutterBottom>Your Room Details</Typography>
      <Paper elevation={2} sx={{ p: 2, backgroundColor: '#f9f9f9' }}>
        <Typography><strong>Hostel:</strong> {userData.roomDetails.hostelName}</Typography>
        <Typography><strong>Room:</strong> {userData.roomDetails.roomNumber}</Typography>
      </Paper>
    </Box>
  );
}

// Student's view of announcements
function AnnouncementsFeed() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        setAnnouncements(querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (error) {
        console.error("Error fetching announcements: ", error);
      }
      setLoading(false);
    };
    fetchAnnouncements();
  }, []);

  if (loading) return <CircularProgress />;

  return (
    <Box mt={4}>
      <Typography variant="h6" gutterBottom>Announcements</Typography>
      {announcements.length === 0 && <Typography>No announcements.</Typography>}
      {announcements.map(item => (
        <Card key={item.id} sx={{ mb: 2 }}>
          <CardContent>
            <Typography variant="h5" component="div">{item.title}</Typography>
            <Typography sx={{ mb: 1.5 }} color="text.secondary">
              By {item.authorName} on {item.createdAt ? new Date(item.createdAt.toDate()).toLocaleDateString() : '...'}
            </Typography>
            <Typography variant="body2">{item.content}</Typography>
          </CardContent>
        </Card>
      ))}
    </Box>
  );
}

// Main component
function StudentDashboard() {
  const { currentUser } = useAuth();
  const [application, setApplication] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (currentUser) {
        try {
          // Fetch application (assuming doc ID is user's UID)
          const appDocRef = doc(db, 'applications', currentUser.uid);
          const appDoc = await getDoc(appDocRef);
          if (appDoc.exists()) setApplication(appDoc.data());

          // Fetch user details (for room info)
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          if (userDoc.exists()) setUser(userDoc.data());

        } catch (error) {
          console.error("Error fetching student data: ", error);
        }
      }
      setLoading(false);
    };
    fetchData();
  }, [currentUser]);

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="100vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
        <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', py: 4 }}>
      <Container maxWidth="md">
      <Paper sx={{ p: { xs: 2, md: 4 }, my: 4 }}>
        <Typography variant="h4" gutterBottom>Welcome, {user?.name || 'Student'}</Typography>
        
        <ApplicationStatus appData={application} />
        
        <RoomDetails userData={user} />
        
        <Divider sx={{ my: 4 }} />
        
        <AnnouncementsFeed />
      </Paper>
    </Container>
    </Box>
  );
}

// This is the line that was missing before
export default StudentDashboard;