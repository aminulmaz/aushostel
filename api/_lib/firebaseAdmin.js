import admin from 'firebase-admin';

// Check if the app is already initialized
if (!admin.apps.length) {
  try {
    // Parse the service account JSON from the environment variable
    const serviceAccount = JSON.parse(process.env.FIREBASE_ADMIN_SDK_JSON);

    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
  } catch (error) {
    console.error('Firebase Admin Initialization Error:', error.message);
  }
}

const adminAuth = admin.auth();
const adminDb = admin.firestore();

export { adminAuth, adminDb };