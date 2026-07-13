import { db } from '../firebase/config';
import { collection, doc, setDoc, getDocs, query, orderBy, onSnapshot } from 'firebase/firestore';

/**
 * Save an exam result to Firestore
 * @param {string} userId - The Firebase auth UID
 * @param {object} resultData - The result object to save
 */
export const saveExamResult = async (userId, resultData) => {
  try {
    if (!userId) throw new Error("User ID is required");
    
    // Create a reference to users/{userId}/pastExams/{resultId}
    const resultRef = doc(collection(db, 'users', userId, 'pastExams'), resultData.id);
    
    await setDoc(resultRef, {
      ...resultData,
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
    callback([]);
    return () => {};
  }
  
  const examsRef = collection(db, 'users', userId, 'pastExams');
  const q = query(examsRef, orderBy('id', 'desc'));
  
  const unsubscribe = onSnapshot(q, (snapshot) => {
    const exams = [];
    snapshot.forEach((doc) => {
      exams.push(doc.data());
    });
    callback(exams, null);
  }, (error) => {
    console.error("Error subscribing to user exams:", error);
    callback(null, error);
  });
  
  return unsubscribe;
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
    const q = query(examsRef, orderBy('id', 'desc'));
    
    const snapshot = await getDocs(q);
    const exams = [];
    
    snapshot.forEach((doc) => {
      exams.push(doc.data());
    });
    
    return exams;
  } catch (error) {
    console.error("Error fetching user exams from Firestore:", error);
    return [];
  }
};
