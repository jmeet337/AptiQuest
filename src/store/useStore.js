import { create } from 'zustand';

const getInitialTheme = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-theme');
    if (saved) return saved;
  }
  return 'dark';
};

const getExamHistory = () => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem('aptiquest-exam-history');
    if (saved) {
      try { return JSON.parse(saved); } catch { return []; }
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

const useStore = create((set, get) => ({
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
    targetExam: 'General Aptitude',
    difficulty: 'Easy',
    questionCount: 10,
    duration: 15,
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
    localStorage.setItem('aptiquest-exam-history', JSON.stringify(history));
    return { examHistory: history };
  }),

  saveExamResult: (result) => set((state) => {
    const newHistory = [result, ...state.examHistory].slice(0, 50); // Keep last 50
    localStorage.setItem('aptiquest-exam-history', JSON.stringify(newHistory));
    return { examHistory: newHistory };
  }),

  clearHistory: () => set(() => {
    localStorage.removeItem('aptiquest-exam-history');
    return { examHistory: [] };
  }),
}));

export default useStore;
