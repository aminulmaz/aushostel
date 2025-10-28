import { adminDb } from '../_lib/firebaseAdmin.js'; // .js added
import { authMiddleware } from '../_lib/authMiddleware.js'; // .js added
import { sendEmail } from '../_lib/brevo.js'; // .js added
import * as admin from 'firebase-admin'; // Needed for FieldValue

async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }
  
  const { userId, appId, roomId } = req.body;

  if (!userId || !appId || !roomId) {
    return res.status(400).json({ message: 'Missing userId, appId, or roomId' });
  }

  try {
    // Run as a Firestore transaction
    const emailDetails = await adminDb.runTransaction(async (transaction) => {
      const roomRef = adminDb.collection('rooms').doc(roomId);
      const appRef = adminDb.collection('applications').doc(appId);
      const userRef = adminDb.collection('users').doc(userId);
      
      const [roomDoc, userDoc, appDoc] = await Promise.all([
        transaction.get(roomRef),
        transaction.get(userRef),
        transaction.get(appRef)
      ]);

      if (!roomDoc.exists) throw new Error("Room not found");
      if (!userDoc.exists) throw new Error("User not found");
      if (!appDoc.exists) throw new Error("Application not found");

      const roomData = roomDoc.data();
      const userData = userDoc.data();

      if (roomData.occupancy >= roomData.capacity) {
        throw new Error("Room is already full");
      }
      
      const hostelDoc = await transaction.get(adminDb.collection('hostels').doc(roomData.hostelId));
      const hostelData = hostelDoc.data();

      const roomDetails = {
        hostelId: roomData.hostelId,
        hostelName: hostelData ? hostelData.name : 'Unknown Hostel',
        roomNumber: roomData.roomNumber,
        roomId: roomId,
      };

      transaction.update(roomRef, {
        occupancy: admin.firestore.FieldValue.increment(1),
        occupants: admin.firestore.FieldValue.arrayUnion(userId)
      });
      
      transaction.update(appRef, { status: 'Allocated' });
      
      transaction.update(userRef, { 
        roomDetails: roomDetails,
        hostelId: roomData.hostelId,
        feeStatus: 'Unpaid' 
      });
      
      // Return details for the email
      return { 
        email: userData.email, 
        name: userData.name, 
        subject: "Room Allocation Successful!", 
        htmlContent: `
          <p>Hello ${userData.name},</p>
          <p>You have been allocated a room:</p>
          <ul>
            <li>Hostel: ${roomDetails.hostelName}</li>
            <li>Room: ${roomDetails.roomNumber}</li>
          </ul>
          <p>Please log in to the portal to pay your fees.</p>
        `
      };
    });
    
    // Send email *after* transaction succeeds
    await sendEmail(emailDetails.email, emailDetails.name, emailDetails.subject, emailDetails.htmlContent);

    return res.status(200).json({ success: true, message: 'Allocation successful' });

  } catch (error) {
    console.error('Allocation Error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}

// Only Admin can allocate
export default authMiddleware(handler, ['admin']);