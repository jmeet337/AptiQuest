// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Allow environment variables on Vercel or local, with fallbacks
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDyd26BDCm9ZQ1-YihN8Mdnv9H5SpHwEYs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "aptiquest-4b21b.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "aptiquest-4b21b",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "aptiquest-4b21b.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "205989978695",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:205989978695:web:d88e18721a4503ff6bc762",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-GRM1Q4E0RC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
