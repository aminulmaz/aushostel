import React, { useState, useEffect } from 'react';
import {
  Container, Paper, Typography, Box, Button, CircularProgress,
  TextField, Stepper, Step, StepLabel, Alert, Grid
} from '@mui/material';
import { Formik, Form, Field } from 'formik';
import * as Yup from 'yup';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../firebase.js';
import { useNavigate, Link } from 'react-router-dom';

// Define validation schemas for each step
const validationSchemaStep1 = Yup.object({
  name: Yup.string().required('Full name is required'),
  studentIdNumber: Yup.string().required('Student ID is required'), // Renamed
  course: Yup.string().required('Course is required'),
  year: Yup.number().min(1).max(5).required('Year of study is required'),
});

const validationSchemaStep2 = Yup.object({
  guardianName: Yup.string().required('Guardian name is required'),
  guardianPhone: Yup.string().matches(/^[0-9]{10}$/, 'Must be a 10-digit phone number').required('Guardian phone is required'),
  address: Yup.string().required('Home address is required'),
});

const steps = ['Personal Details', 'Guardian Information'];
const validationSchemas = [validationSchemaStep1, validationSchemaStep2];

function ApplicationForm() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [hasApplied, setHasApplied] = useState(false);
  const isLastStep = activeStep === steps.length - 1;

  // Check if user has already applied
  useEffect(() => {
    const checkApplication = async () => {
      if (currentUser) {
        const appDocRef = doc(db, 'applications', currentUser.uid);
        const appDoc = await getDoc(appDocRef);
        if (appDoc.exists()) {
          setHasApplied(true);
        }
      }
      setLoading(false);
    };
    checkApplication();
  }, [currentUser]);

  const handleNext = () => setActiveStep((prev) => prev + 1);
  const handleBack = () => setActiveStep((prev) => prev - 1);

  const handleSubmit = async (values, actions) => {
    if (!isLastStep) {
      handleNext();
      actions.setSubmitting(false); 
      return;
    }

    setError('');
    actions.setSubmitting(true);
    
    try {
      const appDocRef = doc(db, 'applications', currentUser.uid);

      const applicationData = {
        ...values,
        studentId: currentUser.uid, 
        email: currentUser.email,
        name: values.name, 
        status: 'Submitted',
        submittedAt: serverTimestamp(), 
      };

      await setDoc(appDocRef, applicationData);
      
      actions.setSubmitting(false);
      navigate('/student/dashboard');

    } catch (err) {
      console.error(err);
      setError('Failed to submit application. Please try again.');
      actions.setSubmitting(false);
    }
  };

  if (loading) {
    return <Box display="flex" justifyContent="center" alignItems="center" height="100vh"><CircularProgress /></Box>;
  }

  if (hasApplied) {
    return (
      <Container maxWidth="sm">
        <Paper sx={{ p: 4, my: 4 }}>
          <Typography variant="h5" gutterBottom>Application Submitted</Typography>
          <Alert severity="info">
            You have already submitted an application. You can check its status on your dashboard.
          </Alert>
          <Button component={Link} to="/student/dashboard" variant="contained" sx={{ mt: 2 }}>
            Go to Dashboard
          </Button>
        </Paper>
      </Container>
    );
  }

  return (
    <Container component="main" maxWidth="md">
      <Paper elevation={6} sx={{ p: { xs: 2, md: 4 }, my: 4 }}>
        <Typography component="h1" variant="h4" align="center">
          Hostel Application
        </Typography>
        <Stepper activeStep={activeStep} sx={{ my: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel>{label}</StepLabel>
            </Step>
          ))}
        </Stepper>

        <Formik
          initialValues={{
            name: '',
            studentIdNumber: '',
            course: '',
            year: '',
            guardianName: '',
            guardianPhone: '',
            address: '',
          }}
          validationSchema={validationSchemas[activeStep]}
          onSubmit={handleSubmit}
          enableReinitialize 
        >
          {({ isSubmitting, errors, touched }) => (
            <Form>
              {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

              {activeStep === 0 && (
                <Grid container spacing={2}>
                  {/* 'item' prop removed */}
                  <Grid xs={12}> 
                    <Field
                      as={TextField}
                      name="name"
                      label="Full Name"
                      fullWidth
                      required
                      error={touched.name && !!errors.name}
                      helperText={touched.name && errors.name}
                    />
                  </Grid>
                  {/* 'item' prop removed */}
                  <Grid xs={12} sm={6}> 
                    <Field
                      as={TextField}
                      name="studentIdNumber" 
                      label="Student ID Number"
                      fullWidth
                      required
                      error={touched.studentIdNumber && !!errors.studentIdNumber}
                      helperText={touched.studentIdNumber && errors.studentIdNumber}
                    />
                  </Grid>
                  {/* 'item' prop removed */}
                  <Grid xs={12} sm={6}> 
                    <Field
                      as={TextField}
                      name="course"
                      label="Course (e.g., B.Tech)"
                      fullWidth
                      required
                      error={touched.course && !!errors.course}
                      helperText={touched.course && errors.course}
                    />
                  </Grid>
                  {/* 'item' prop removed */}
                  <Grid xs={12} sm={6}> 
                    <Field
                      as={TextField}
                      name="year"
                      label="Year of Study"
                      type="number"
                      fullWidth
                      required
                      error={touched.year && !!errors.year}
                      helperText={touched.year && errors.year}
                    />
                  </Grid>
                </Grid>
              )}

              {activeStep === 1 && (
                <Grid container spacing={2}>
                  {/* 'item' prop removed */}
                  <Grid xs={12} sm={6}> 
                    <Field
                      as={TextField}
                      name="guardianName"
                      label="Guardian's Full Name"
                      fullWidth
                      required
                      error={touched.guardianName && !!errors.guardianName}
                      helperText={touched.guardianName && errors.guardianName}
                    />
                  </Grid>
                  {/* 'item' prop removed */}
                  <Grid xs={12} sm={6}> 
                    <Field
                      as={TextField}
                      name="guardianPhone"
                      label="Guardian's Phone Number"
                      fullWidth
                      required
                      error={touched.guardianPhone && !!errors.guardianPhone}
                      helperText={touched.guardianPhone && errors.guardianPhone}
                    />
                  </Grid>
                  {/* 'item' prop removed */}
                  <Grid xs={12}> 
                    <Field
                      as={TextField}
                      name="address"
                      label="Permanent Home Address"
                      multiline
                      rows={4}
                      fullWidth
                      required
                      error={touched.address && !!errors.address}
                      helperText={touched.address && errors.address}
                    />
                  </Grid>
                </Grid>
              )}

              <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
                {activeStep !== 0 && (
                  <Button onClick={handleBack} sx={{ mr: 1 }} disabled={isSubmitting}>
                    Back
                  </Button>
                )}
                <Button
                  type="submit"
                  variant="contained"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? <CircularProgress size={24} /> : (isLastStep ? 'Submit Application' : 'Next')}
                </Button>
              </Box>
            </Form>
          )}
        </Formik>
      </Paper>
    </Container>
  );
}

export default ApplicationForm;