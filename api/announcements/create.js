import { adminDb } from '../_lib/firebaseAdmin';
import { authMiddleware } from '../_lib/authMiddleware';

async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const { title, content } = req.body;
  const { uid, role } = req.user; // Get user info from middleware

  if (!title || !content) {
    return res.status(400).json({ message: 'Title and content are required.' });
  }

  try {
    // Get the author's name from their user doc
    const userDoc = await adminDb.collection('users').doc(uid).get();
    const authorName = userDoc.exists ? userDoc.data().name : (role === 'admin' ? 'Admin' : 'Warden');
    
    const newAnnouncement = {
      title,
      content,
      authorId: uid,
      authorName: authorName,
      createdAt: new Date(),
    };

    const docRef = await adminDb.collection('announcements').add(newAnnouncement);

    return res.status(201).json({ success: true, id: docRef.id });

  } catch (error) {
    console.error('Error creating announcement:', error);
    return res.status(500).json({ message: 'Internal Server Error' });
  }
}

// Only 'admin' and 'warden' can post
export default authMiddleware(handler, ['admin', 'warden']);