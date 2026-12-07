import { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase/config';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import SelectExam from './pages/SelectExam';
import Exam from './pages/Exam';
import Results from './pages/Results';
import Overview from './pages/Overview';
import Landing from './pages/Landing';
import useStore from './store/useStore';
import { saveUserProfile, subscribeToUserExams } from './services/dbService';

function App() {
  const user = useStore(state => state.user);
  const setUser = useStore(state => state.setUser);
  const setExamHistory = useStore(state => state.setExamHistory);
  const theme = useStore(state => state.theme);
  const [isAuthChecking, setIsAuthChecking] = useState(!user);

  // Apply theme on mount and when it changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Listen to Firebase Auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser?.uid && currentUser?.email) {
        setUser({ uid: currentUser.uid, email: currentUser.email });
        // Save plain unencrypted email to Firestore
        saveUserProfile(currentUser.uid, currentUser.email).catch(() => {});
      } else {
        setUser(null);
      }
      setIsAuthChecking(false);
    });
    return () => unsubscribe();
  }, [setUser]);

  // Real-time Firestore sync across the entire app
  useEffect(() => {
    let unsubscribe = () => {};
    if (user?.uid) {
      unsubscribe = subscribeToUserExams(user.uid, (exams, error) => {
        if (!error && Array.isArray(exams)) {
          setExamHistory(exams);
        }
      });
    } else {
      setExamHistory([]);
    }
    return () => unsubscribe();
  }, [user?.uid, setExamHistory]);

  if (isAuthChecking) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }
  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
        
        <Route 
          path="/dashboard" 
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } 
        />

        <Route 
          path="/select-exam" 
          element={
            <ProtectedRoute>
              <SelectExam />
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/exam" 
          element={
            <ProtectedRoute>
              <Exam />
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/results" 
          element={
            <ProtectedRoute>
              <Results />
            </ProtectedRoute>
          } 
        />

        <Route 
          path="/overview" 
          element={
            <ProtectedRoute>
              <Overview />
            </ProtectedRoute>
          } 
        />
        
        <Route path="/" element={<Landing />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;
