import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const getInitialTheme = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-theme');
    if (saved) return saved;
  }
  return 'dark';
};

// Clean up legacy unscoped exam history key from older test versions
if (typeof window !== 'undefined') {
  try {
    localStorage.removeItem('aptiquest-exam-history');
  } catch {
    // ignore
  }
}

const getInitialUser = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-user');
    if (saved) {
      try { return JSON.parse(saved); } catch { return null; }
    }
  }
  return null;
};

const getUserExamHistory = (userId) => {
  if (typeof window !== 'undefined' && userId) {
    try {
      const saved = localStorage.getItem(`aptiquest-exam-history_${userId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error("Failed to parse user exam history", e);
    }
  }
  return [];
};

const initialUser = getInitialUser();

const useStore = create(
  persist(
    (set) => ({
      user: initialUser,
      setUser: (user) => set(() => {
        if (user?.uid) {
          localStorage.setItem('aptiquest-user', JSON.stringify(user));
          const userHistory = getUserExamHistory(user.uid);
          return { user, examHistory: userHistory };
        } else {
          localStorage.removeItem('aptiquest-user');
          return { user: null, examHistory: [] };
        }
      }),

      theme: getInitialTheme(),
      toggleTheme: () => set((state) => {
        const newTheme = state.theme === 'dark' ? 'light' : 'dark';
        localStorage.setItem('aptiquest-theme', newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
        return { theme: newTheme };
      }),
      
      examConfig: {
        targetExam: 'Placement Aptitude',
        difficulty: 'Easy',
        questionCount: 20,
        duration: 30,
        negativeMarking: false,
        topics: ['Quantitative', 'Logical', 'Verbal', 'Technical'],
      },
      setExamConfig: (config) => set((state) => ({ examConfig: { ...state.examConfig, ...config } })),
      
      examData: {
        questions: [],
        currentQuestionIndex: 0,
        answers: {},
        timeRemaining: 0,
        isExamActive: false,
        isExamFinished: false,
        violationReason: null,
      },
      setExamData: (data) => set((state) => ({ examData: { ...state.examData, ...data } })),
      setAnswer: (questionIndex, answer) => set((state) => ({
        examData: {
          ...state.examData,
          answers: { ...state.examData.answers, [questionIndex]: answer }
        }
      })),
      resetExam: () => set(() => ({
        examData: {
          questions: [],
          currentQuestionIndex: 0,
          answers: {},
          timeRemaining: 0,
          isExamActive: false,
          isExamFinished: false,
          violationReason: null,
        }
      })),

      // === EXAM HISTORY (User-Scoped & Real-Time Sync) ===
      examHistory: initialUser?.uid ? getUserExamHistory(initialUser.uid) : [],
      
      setExamHistory: (history) => set((state) => {
        const safeHistory = Array.isArray(history) ? history : [];
        if (state.user?.uid) {
          try {
            localStorage.setItem(`aptiquest-exam-history_${state.user.uid}`, JSON.stringify(safeHistory));
          } catch {
            // ignore
          }
        }
        return { examHistory: safeHistory };
      }),

      saveExamResult: (result) => set((state) => {
        const currentList = Array.isArray(state.examHistory) ? state.examHistory : [];
        const newHistory = [result, ...currentList].slice(0, 50); // Keep last 50
        if (state.user?.uid) {
          try {
            localStorage.setItem(`aptiquest-exam-history_${state.user.uid}`, JSON.stringify(newHistory));
          } catch {
            // ignore
          }
        }
        return { examHistory: newHistory };
      }),

      clearHistory: () => set((state) => {
        if (state.user?.uid) {
          try {
            localStorage.removeItem(`aptiquest-exam-history_${state.user.uid}`);
          } catch {
            // ignore
          }
        }
        return { examHistory: [] };
      }),
    }),
    {
      name: 'aptiquest-exam-storage',
      partialize: (state) => ({ 
        examData: state.examData, 
        examConfig: state.examConfig 
      }),
    }
  )
);

export default useStore;
