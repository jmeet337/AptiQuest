// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your actual Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDyd26BDCm9ZQ1-YihN8Mdnv9H5SpHwEYs",
  authDomain: "aptiquest-4b21b.firebaseapp.com",
  projectId: "aptiquest-4b21b",
  storageBucket: "aptiquest-4b21b.firebasestorage.app",
  messagingSenderId: "205989978695",
  appId: "1:205989978695:web:d88e18721a4503ff6bc762",
  measurementId: "G-GRM1Q4E0RC"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
