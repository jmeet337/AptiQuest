import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut
} from "firebase/auth";
import { auth } from "../firebase/config";
import { saveUserProfile } from "./dbService";

const AUTH_ERROR_MESSAGES = {
  'auth/invalid-credential': 'Invalid email or password. Please check your credentials and try again.',
  'auth/wrong-password': 'Incorrect password. Please try again.',
  'auth/user-not-found': 'No account found with this email address.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/email-already-in-use': 'An account with this email already exists. Please sign in instead.',
  'auth/weak-password': 'Password is too weak. Please use at least 6 characters.',
  'auth/user-disabled': 'This account has been disabled. Please contact support.',
  'auth/too-many-requests': 'Too many failed attempts. Please wait a moment and try again.',
  'auth/network-request-failed': 'Network error. Please check your internet connection and try again.',
};

const formatAuthError = (error) => {
  if (error?.code && AUTH_ERROR_MESSAGES[error.code]) {
    return AUTH_ERROR_MESSAGES[error.code];
  }
  return error?.message || 'An unexpected error occurred. Please try again.';
};

export const registerUser = async (email, password) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    // Save plain unencrypted user email in Firestore
    await saveUserProfile(userCredential.user.uid, email);
    return { user: userCredential.user, error: null };
  } catch (error) {
    return { user: null, error: formatAuthError(error) };
  }
};

export const loginUser = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    // Ensure plain unencrypted user email is stored in Firestore
    saveUserProfile(userCredential.user.uid, email).catch(() => {});
    return { user: userCredential.user, error: null };
  } catch (error) {
    return { user: null, error: formatAuthError(error) };
  }
};

export const logoutUser = async () => {
  try {
    await signOut(auth);
    return { error: null };
  } catch (error) {
    return { error: formatAuthError(error) };
  }
};
