import { adminDb } from '../_lib/firebaseAdmin.js'; // .js added
import { authMiddleware } from '../_lib/authMiddleware.js'; // .js added

async function handler(req, res) {
  const { type, data, id } = req.body;

  try {
    if (req.method === 'POST') {
      // --- CREATE ---
      const collectionName = type === 'Hostel' ? 'hostels' : 'rooms';
      // Use setDoc with a specific ID if provided, or add to auto-generate
      const docRef = data.id ? adminDb.collection(collectionName).doc(data.id) : adminDb.collection(collectionName).doc();
      await docRef.set({ ...data, id: docRef.id }); // Ensure ID is saved
      return res.status(201).json({ success: true, id: docRef.id });
    }
    
    else if (req.method === 'PUT') {
      // --- UPDATE ---
      if (!data || !data.id) return res.status(400).json({ message: 'Missing document ID for update' });
      
      const collectionName = type === 'Hostel' ? 'hostels' : 'rooms';
      const { id: docId, ...updateData } = data; // Separate ID from rest of data
      
      const docRef = adminDb.collection(collectionName).doc(docId);
      await docRef.update(updateData);
      return res.status(200).json({ success: true, id: docId });
    }
    
    else if (req.method === 'DELETE') {
      // --- DELETE ---
      if (!type || !id) return res.status(400).json({ message: 'Missing type or ID for delete' });
      
      const collectionName = type === 'Hostel' ? 'hostels' : 'rooms';
      
      // TODO: Add logic to prevent deleting a hostel/room with occupants
      
      await adminDb.collection(collectionName).doc(id).delete();
      return res.status(200).json({ success: true, message: 'Deleted successfully' });
    }
    
    else {
      return res.status(405).json({ message: 'Method Not Allowed' });
    }

  } catch (error) {
    console.error(`Error in /api/rooms/manage [${req.method}]:`, error);
    return res.status(500).json({ message: 'Internal Server Error', error: error.message });
  }
}

// Only 'admin' can access this endpoint for any method
export default authMiddleware(handler, ['admin']);