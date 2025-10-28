import { adminDb } from '../_lib/firebaseAdmin.js';
import { authMiddleware } from '../_lib/authMiddleware.js';
import { sendEmail } from '../_lib/brevo.js';

async function handler(req, res) {
  // Check if it's the right method first
  if (req.method !== 'POST') {
    console.log(`[API /updateStatus] Method Not Allowed: ${req.method}`);
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  // Get data from the request body
  const { appId, studentId, newStatus } = req.body;
  console.log(`[API /updateStatus] Received request: appId=${appId}, studentId=${studentId}, newStatus=${newStatus}`); // <-- Log received data

  // Basic validation
  if (!appId || !studentId || !newStatus) {
    console.error('[API /updateStatus] Error: Missing required fields.');
    return res.status(400).json({ message: 'Missing required fields.' });
  }

  try {
    // 1. Update the application status in Firestore
    console.log(`[API /updateStatus] Attempting to update Firestore doc: applications/${appId}`); // <-- Log before DB update
    const appRef = adminDb.collection('applications').doc(appId);
    await appRef.update({ status: newStatus });
    console.log(`[API /updateStatus] Firestore update successful.`); // <-- Log after DB update

    // 2. Send an email notification (optional but good)
    try {
      console.log(`[API /updateStatus] Attempting to fetch user data for email: users/${studentId}`); // <-- Log before fetching user
      const userDoc = await adminDb.collection('users').doc(studentId).get();
      
      if(userDoc.exists) {
        const userData = userDoc.data();
        console.log(`[API /updateStatus] User data found. Preparing email for ${userData.email}`); // <-- Log user data
        
        const subject = `Your Hostel Application Status: ${newStatus}`;
        const htmlContent = `
          <h1>Hostel Application Update</h1>
          <p>Hello ${userData.name || 'Student'},</p>
          <p>Your application status has been updated to: <strong>${newStatus}</strong>.</p>
          ${newStatus === 'Approved' ? '<p>You will be notified once a room is allocated.</p>' : ''}
          ${newStatus === 'Rejected' ? '<p>We regret to inform you that your application could not be approved at this time.</p>' : ''}
          <p>Thank you,<br/>Hostel Administration</p>
        `;
        
        console.log(`[API /updateStatus] Sending email...`); // <-- Log before sending email
        await sendEmail(userData.email, userData.name || 'Student', subject, htmlContent);
        console.log(`[API /updateStatus] Email function completed.`); // <-- Log after email attempt

      } else {
         console.warn(`[API /updateStatus] User document ${studentId} not found. Cannot send email.`); // <-- Warn if user not found
      }
    } catch (emailError) {
      // Log email errors but don't stop the success response
      console.error("[API /updateStatus] Failed to send email, but status was updated.", emailError); 
    }
    
    // If everything worked up to here, send success
    console.log(`[API /updateStatus] Sending success response.`); // <-- Log before success response
    return res.status(200).json({ success: true, newStatus });

  } catch (error) {
    // --- THIS IS THE IMPORTANT PART ---
    // Log the detailed error before sending a 500 response
    console.error('[API /updateStatus] --- CATCH BLOCK ERROR ---:', error); 
    return res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
}

// Wrap the handler with the auth middleware, allowing only 'admin'
export default authMiddleware(handler, ['admin']);