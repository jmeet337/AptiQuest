import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

const getInitialTheme = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-theme');
    if (saved) return saved;
  }
  return 'dark';
};

const getExamHistory = () => {
  if (typeof window !== 'undefined') {
    try {
      const saved = localStorage.getItem('aptiquest-exam-history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.error("Failed to parse exam history", e);
    }
  }
  return [];
};

const getInitialUser = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-user');
    if (saved) {
      try { return JSON.parse(saved); } catch { return null; }
    }
  }
  return null;
};

const useStore = create(
  persist(
    (set, get) => ({
      user: getInitialUser(),
  setUser: (user) => set(() => {
    if (user) {
      localStorage.setItem('aptiquest-user', JSON.stringify(user));
    } else {
      localStorage.removeItem('aptiquest-user');
    }
    return { user };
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

  // === EXAM HISTORY ===
  examHistory: getExamHistory(),
  
  setExamHistory: (history) => set(() => {
    const safeHistory = Array.isArray(history) ? history : [];
    localStorage.setItem('aptiquest-exam-history', JSON.stringify(safeHistory));
    return { examHistory: safeHistory };
  }),

  saveExamResult: (result) => set((state) => {
    const currentList = Array.isArray(state.examHistory) ? state.examHistory : [];
    const newHistory = [result, ...currentList].slice(0, 50); // Keep last 50
    localStorage.setItem('aptiquest-exam-history', JSON.stringify(newHistory));
    return { examHistory: newHistory };
  }),

  clearHistory: () => set(() => {
    localStorage.removeItem('aptiquest-exam-history');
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
