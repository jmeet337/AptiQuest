import { db } from '../firebase/config';
import { collection, doc, setDoc, getDocs, onSnapshot } from 'firebase/firestore';

/**
 * Save user profile document with plain unencrypted email to Firestore
 * @param {string} userId - The Firebase auth UID
 * @param {string} email - Plain text email
 */
export const saveUserProfile = async (userId, email) => {
  try {
    if (!userId) throw new Error("User ID is required");
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      uid: userId,
      email: email, // plain text, unencrypted email
      updatedAt: new Date().toISOString()
    }, { merge: true });
    return { success: true };
  } catch (error) {
    console.warn("Could not save profile to /users/" + userId + " (Firestore rules need to be published in Firebase Console):", error.message);
    return { success: false, error: error.message };
  }
};

/**
 * Save an exam result to Firestore
 * @param {string} userId - The Firebase auth UID
 * @param {object} resultData - The result object to save
 * @param {string} userEmail - The user's plain text email
 */
export const saveExamResult = async (userId, resultData, userEmail = null) => {
  try {
    if (!userId) throw new Error("User ID is required");
    
    // Also ensure user profile has plain email
    if (userEmail) {
      saveUserProfile(userId, userEmail).catch(() => {});
    }

    // Create a reference to users/{userId}/pastExams/{resultId}
    const resultRef = doc(collection(db, 'users', userId, 'pastExams'), resultData.id);
    
    await setDoc(resultRef, {
      ...resultData,
      userId: userId,
      userEmail: userEmail || resultData.userEmail || null,
      createdAt: new Date().toISOString()
    });
    
    return { success: true };
  } catch (error) {
    console.error("Error saving exam result to Firestore:", error);
    return { success: false, error: error.message };
  }
};

/**
 * Subscribe to all past exams for a user in realtime
 * @param {string} userId - The Firebase auth UID
 * @param {function} callback - Function to call with the updated exams array
 * @returns {function} Unsubscribe function
 */
export const subscribeToUserExams = (userId, callback) => {
  if (!userId) {
    callback([], null);
    return () => {};
  }
  
  try {
    const examsRef = collection(db, 'users', userId, 'pastExams');
    
    // Listen directly to the pastExams collection in real-time
    const unsubscribe = onSnapshot(examsRef, (snapshot) => {
      const exams = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        exams.push({ ...data, id: data.id || doc.id });
      });

      // Sort descending by date/id in memory (guarantees order without requiring custom indexes)
      exams.sort((a, b) => {
        const timeA = new Date(a.date || a.createdAt || Number(a.id) || 0).getTime();
        const timeB = new Date(b.date || b.createdAt || Number(b.id) || 0).getTime();
        return timeB - timeA;
      });

      callback(exams, null);
    }, (error) => {
      console.warn("Real-time exam subscription warning:", error.message);
      callback([], error);
    });
    
    return unsubscribe;
  } catch (err) {
    console.warn("Failed to initiate real-time subscription:", err.message);
    callback([], err);
    return () => {};
  }
};

/**
 * Fetch all past exams for a user
 * @param {string} userId - The Firebase auth UID
 * @returns {Array} Array of past exam results
 */
export const getUserExams = async (userId) => {
  try {
    if (!userId) throw new Error("User ID is required");
    
    const examsRef = collection(db, 'users', userId, 'pastExams');
    const snapshot = await getDocs(examsRef);
    const exams = [];
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      exams.push({ ...data, id: data.id || doc.id });
    });

    exams.sort((a, b) => {
      const timeA = new Date(a.date || a.createdAt || Number(a.id) || 0).getTime();
      const timeB = new Date(b.date || b.createdAt || Number(b.id) || 0).getTime();
      return timeB - timeA;
    });
    
    return exams;
  } catch (error) {
    console.warn("Error fetching user exams from Firestore:", error.message);
    return [];
  }
};
