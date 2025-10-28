import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../firebase.js';
import { Button, Paper, Typography, Box, Alert, CircularProgress, Divider } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import { Link } from 'react-router-dom'; // Added Link import

// This function loads the Razorpay script
function loadScript(src) {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function PaymentPage() {
  const { currentUser } = useAuth();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paymentLoading, setPaymentLoading] = useState(false);
  const [error, setError] = useState('');

  // Example fee amount. You could also store this in Firebase.
  const FEE_AMOUNT = 50000; // This is in PAISA (e.g., 500.00 INR)

  // Set up a real-time listener for user data
  useEffect(() => {
    if (!currentUser) {
      setLoading(false);
      return;
    }

    const userDocRef = doc(db, 'users', currentUser.uid);
    // onSnapshot listens for real-time changes
    const unsubscribe = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        setUserData(doc.data());
      } else {
        setError('User data not found.');
      }
      setLoading(false);
    }, (err) => {
      console.error(err);
      setError('Failed to fetch user data.');
      setLoading(false);
    });

    // Cleanup listener on unmount
    return () => unsubscribe();
  }, [currentUser]);

  const getAuthToken = () => currentUser.getIdToken();

  const displayRazorpay = async () => {
    setError('');
    setPaymentLoading(true);

    const res = await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    if (!res) {
      setError('Razorpay SDK failed to load. Are you online?');
      setPaymentLoading(false);
      return;
    }

    try {
      // 1. Create a payment order on our server
      const token = await getAuthToken();
      const orderResponse = await fetch('/api/payments/createOrder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: FEE_AMOUNT,
          currency: 'INR'
        })
      });

      const orderData = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(orderData.message);

      // 2. Configure Razorpay options
      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY_ID,
        amount: orderData.amount,
        currency: orderData.currency,
        name: 'Hostel Fee Payment',
        description: `Annual fee for ${userData?.roomDetails?.hostelName || 'Hostel'}`, // Added fallback
        order_id: orderData.id,
        // This 'handler' function runs after payment is successful
        handler: async (response) => {
          try {
            const verifyToken = await getAuthToken();
            const verificationResponse = await fetch('/api/payments/verifySignature', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${verifyToken}`
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verificationData = await verificationResponse.json();
            if (!verificationResponse.ok) throw new Error(verificationData.message);

            // Payment is verified and status is updated in Firestore!
            // The 'onSnapshot' listener will automatically update the UI.

          } catch (verifyError) {
            console.error(verifyError);
            setError('Payment verification failed. Please contact admin.');
          }
        },
        prefill: {
          name: userData?.name || '', // Added fallback
          email: userData?.email || '', // Added fallback
        },
        theme: {
          color: '#0052cc' // Use our theme's primary color
        }
      };

      // 3. Open the Razorpay checkout modal
      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to create payment order.');
    }
    setPaymentLoading(false);
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" p={4}>
        <CircularProgress />
      </Box>
    );
  }

  // --- Render different UI based on user's status ---

  const renderPaymentStatus = () => {
    if (userData?.feeStatus === 'Paid') {
      return (
        <Alert severity="success" variant="filled">
          <Typography variant="h6">Payment Successful!</Typography>
          Your hostel fees are paid. Thank you!
        </Alert>
      );
    }

    if (userData?.feeStatus === 'Unpaid' && userData?.roomDetails) {
      return (
        <Box>
          <Alert severity="warning" sx={{ mb: 3 }}>
            Your hostel fee payment is pending.
          </Alert>
          <Typography variant="h4" gutterBottom>
            Pay Hostel Fee
          </Typography>
          <Typography variant="h5" color="primary" sx={{ mb: 2 }}>
            Amount: ₹{(FEE_AMOUNT / 100).toFixed(2)}
          </Typography>
          <Divider sx={{ my: 2 }} />
          <Typography gutterBottom>
            <strong>Hostel:</strong> {userData.roomDetails.hostelName}
          </Typography>
          <Typography gutterBottom>
            <strong>Room:</strong> {userData.roomDetails.roomNumber}
          </Typography>
          <Button
            variant="contained"
            color="primary"
            size="large"
            onClick={displayRazorpay}
            disabled={paymentLoading}
            sx={{ mt: 3, width: '100%', py: 1.5 }}
          >
            {paymentLoading ? <CircularProgress size={24} color="inherit" /> : 'Pay Now'}
          </Button>
        </Box>
      );
    }

    if (userData?.status === 'Approved') { // Checking application status if feeStatus isn't set
       return <Alert severity="info">Your application is approved. You can pay your fees once a room is allocated to you.</Alert>
    }

    return <Alert severity="info">You must apply and be allocated a room before you can pay fees.</Alert>
  };

  return (
    <Paper sx={{ p: { xs: 2, md: 4 } }}>
      <Box display="flex" alignItems="center" mb={2}>
        <SchoolIcon color="primary" sx={{ fontSize: 40, mr: 2 }} />
        <Typography variant="h4">Payments</Typography>
      </Box>
      <Divider sx={{ mb: 4 }} />
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {renderPaymentStatus()}
    </Paper>
  );
}

export default PaymentPage;