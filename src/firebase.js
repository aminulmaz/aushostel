import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// !! REPLACE THIS with the keys you copied from Firebase !!
const firebaseConfig = {
  apiKey: "AIzaSyBF9f5wPzzYi11pc6hwmuuuwPOBm_LjVAo",
  authDomain: "aushostel-6a381.firebaseapp.com",
  projectId: "aushostel-6a381",
  storageBucket: "aushostel-6a381.firebasestorage.app",
  messagingSenderId: "793497846683",
  appId: "1:793497846683:web:c1c3fcaf6858a3a1b0973e",
  measurementId: "G-879RCBDNE6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };