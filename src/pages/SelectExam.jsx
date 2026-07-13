  import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { fetchQuestions } from '../services/questionService';
import { 
  Play, GraduationCap, Gauge, Hash, Clock, ToggleLeft, ToggleRight, 
  Shield, Brain, ChevronRight, Calculator, Lightbulb, 
  MessageSquare, Cpu, Globe, Landmark, Microscope, Atom, Dna, Library, ChevronLeft
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const EXAM_CONFIG_MAPPING = {
  'General Aptitude': { topics: ['Quantitative', 'Logical', 'Verbal', 'Technical'], duration: 15, negativeMarking: false, questionCount: 10 },
  'Placement Aptitude': { topics: ['Quantitative', 'Logical', 'Verbal', 'Technical'], duration: 30, negativeMarking: false, questionCount: 20 },
  'Software Engineer Interview': { topics: ['Computers', 'Logical'], duration: 60, negativeMarking: true, questionCount: 20 },
  'Data Science Interview': { topics: ['Mathematics', 'Computers', 'Logical'], duration: 60, negativeMarking: true, questionCount: 20 },
  'MBA Interview / CAT': { topics: ['Quantitative', 'Logical', 'Verbal', 'General Knowledge', 'Current Affairs'], duration: 60, negativeMarking: true, questionCount: 50 },
  'MCA Interview / NIMCET': { topics: ['Mathematics', 'Computers', 'Logical'], duration: 60, negativeMarking: true, questionCount: 50 },
  'UPSC / Civil Services': { topics: ['History', 'Geography', 'Politics', 'General Knowledge', 'Current Affairs'], duration: 60, negativeMarking: true, questionCount: 100 },
  'JEE / Engineering': { topics: ['Mathematics', 'Physics', 'Computers'], duration: 60, negativeMarking: true, questionCount: 50 },
  'NEET / Medical': { topics: ['Biology', 'Physics', 'Science & Nature'], duration: 60, negativeMarking: true, questionCount: 100 },
  'Banking / IBPS': { topics: ['Quantitative', 'Logical', 'General Knowledge', 'Current Affairs'], duration: 60, negativeMarking: true, questionCount: 50 },
  'SSC CGL': { topics: ['Quantitative', 'Logical', 'General Knowledge', 'Current Affairs'], duration: 60, negativeMarking: true, questionCount: 100 },
  'SAT / GRE': { topics: ['Mathematics', 'Verbal'], duration: 60, negativeMarking: false, questionCount: 50 },
};

const difficultyConfig = {
  'Easy': { icon: '🌱', desc: 'Foundational concepts' },
  'Moderate': { icon: '⚡', desc: 'Intermediate challenge' },
  'Hard': { icon: '🔥', desc: 'Expert level difficulty' },
};

const SelectExam = () => {
  const navigate = useNavigate();
  const { examConfig, setExamConfig, setExamData, user } = useStore();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showSecurityPopup, setShowSecurityPopup] = useState(false);
  const [step, setStep] = useState(1);

  const handleExamChange = (targetExam) => {
    const config = EXAM_CONFIG_MAPPING[targetExam] || EXAM_CONFIG_MAPPING['General Aptitude'];
    
    setExamConfig({ 
      targetExam, 
      topics: config.topics,
      duration: config.duration,
      negativeMarking: config.negativeMarking,
      questionCount: config.questionCount
    });
    setStep(2);
  };

  const handleStartExam = (e) => {
    e.preventDefault();
    if (examConfig.topics.length === 0) {
      setError("Please select at least one topic.");
      return;
    }
    setError(null);
    setShowSecurityPopup(true);
  };

  const confirmStartExam = async () => {
    setLoading(true);
    setError(null);

    const questions = await fetchQuestions(
      examConfig.questionCount, 
      examConfig.difficulty, 
      examConfig.topics,
      examConfig.targetExam
    );
    
    if (questions.length === 0) {
      setError("Failed to fetch questions. Please try again.");
      setLoading(false);
      setShowSecurityPopup(false);
      return;
    }

    setExamData({
      questions,
      currentQuestionIndex: 0,
      answers: {},
      timeRemaining: examConfig.duration * 60,
      isExamActive: true,
      isExamFinished: false,
      violationReason: null,
    });

    setLoading(false);
    setShowSecurityPopup(false);
    navigate('/exam');
  };

  const currentDiff = difficultyConfig[examConfig.difficulty];

  return (
    <div className="min-h-screen gradient-bg relative overflow-hidden">
      {/* Background Orbs */}
      <div className="orb w-96 h-96 bg-primary-600 top-[-5%] right-[10%] animate-pulse-slow"></div>
      <div className="orb w-72 h-72 bg-purple-600 bottom-[10%] left-[-5%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      {/* Navigation */}
      <nav className="relative z-10 glass border-b th-divider">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Logo />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="hidden md:flex items-center gap-2 glass-light rounded-full px-4 py-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="th-body text-sm">{user?.email || 'Student'}</span>
            </div>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-10">
        <div className="mb-10 animate-slide-up flex items-center justify-between">
          <div>
            <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 text-primary-400 hover:text-primary-300 font-medium text-sm mb-4 transition-colors">
              <ChevronLeft className="w-4 h-4" />
              Back to Dashboard
            </button>
            <h1 className="text-4xl md:text-5xl font-display font-bold th-heading mb-3">
              Start New <span className="gradient-text">Exam</span>
            </h1>
            <p className="th-muted text-lg">
              {step === 1 ? "Select your target exam to begin" : "Review and customize your exam configuration"}
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-xl mb-8 text-sm animate-slide-up flex items-center gap-3">
            <Shield className="w-5 h-5 shrink-0" />
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 animate-slide-up-delayed">
            {Object.keys(EXAM_CONFIG_MAPPING).map((examName) => (
              <button
                key={examName}
                onClick={() => handleExamChange(examName)}
                className="glass rounded-2xl p-6 text-left card-hover transition-all duration-300 group hover:border-primary-500/50"
              >
                <div className="w-12 h-12 rounded-xl bg-primary-500/10 flex items-center justify-center mb-4 group-hover:bg-primary-500/20 transition-colors">
                  <GraduationCap className="w-6 h-6 text-primary-400" />
                </div>
                <h3 className="font-display font-semibold th-heading text-lg mb-2">{examName}</h3>
                <p className="text-xs th-faint line-clamp-2">
                  {EXAM_CONFIG_MAPPING[examName].topics.join(', ')}
                </p>
              </button>
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="animate-slide-up-delayed">
            <form onSubmit={handleStartExam}>
              <div className="glass rounded-3xl p-8">
                <div className="flex items-center gap-3 mb-8">
                  <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                    <Brain className="w-5 h-5 text-primary-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-display font-semibold th-heading">{examConfig.targetExam}</h2>
                    <p className="text-xs th-muted">Customize parameters if needed</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Difficulty Level */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium th-body">
                      <Gauge className="w-4 h-4 text-primary-400" />
                      Difficulty Level
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {Object.entries(difficultyConfig).map(([level, config]) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setExamConfig({ difficulty: level })}
                          className={`p-3 rounded-xl text-center transition-all duration-300 ${
                            examConfig.difficulty === level
                              ? 'bg-primary-500/20 border border-primary-500/50 th-heading shadow-lg shadow-primary-500/10'
                              : 'glass-light th-muted hover:th-heading hover:bg-white/10'
                          }`}
                        >
                          <div className="text-lg mb-1">{config.icon}</div>
                          <div className="text-xs font-semibold">{level}</div>
                        </button>
                      ))}
                    </div>
                    <p className="text-xs th-faint pl-1">{currentDiff.desc}</p>
                  </div>

                  {/* Question Count */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium th-body">
                      <Hash className="w-4 h-4 text-primary-400" />
                      Number of Questions
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[10, 20, 50, 100].map((count) => (
                        <button
                          key={count}
                          type="button"
                          onClick={() => setExamConfig({ questionCount: count })}
                          className={`p-3 rounded-xl text-center transition-all duration-300 ${
                            examConfig.questionCount === count
                              ? 'bg-primary-500/20 border border-primary-500/50 th-heading shadow-lg shadow-primary-500/10'
                              : 'glass-light th-muted hover:th-heading hover:bg-white/10'
                          }`}
                        >
                          <div className="text-lg font-display font-bold">{count}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Duration */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium th-body">
                      <Clock className="w-4 h-4 text-primary-400" />
                      Time Duration
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[15, 30, 60].map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => setExamConfig({ duration: time })}
                          className={`p-3 rounded-xl text-center transition-all duration-300 ${
                            examConfig.duration === time
                              ? 'bg-primary-500/20 border border-primary-500/50 th-heading shadow-lg shadow-primary-500/10'
                              : 'glass-light th-muted hover:th-heading hover:bg-white/10'
                          }`}
                        >
                          <div className="text-lg font-display font-bold">{time}</div>
                          <div className="text-xs th-faint">min</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Negative Marking */}
                  <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-medium th-body">
                      <Shield className="w-4 h-4 text-primary-400" />
                      Negative Marking
                    </label>
                    <button
                      type="button"
                      onClick={() => setExamConfig({ negativeMarking: !examConfig.negativeMarking })}
                      className={`w-full p-4 rounded-xl flex items-center justify-between transition-all duration-300 ${
                        examConfig.negativeMarking
                          ? 'bg-amber-500/10 border border-amber-500/30'
                          : 'glass-light'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          examConfig.negativeMarking ? 'bg-amber-500/20' : 'bg-surface-700/50'
                        }`}>
                          {examConfig.negativeMarking ? '⚠️' : '✓'}
                        </div>
                        <div className="text-left">
                          <div className={`font-medium text-sm ${examConfig.negativeMarking ? 'text-amber-300' : 'th-body'}`}>
                            {examConfig.negativeMarking ? 'Enabled' : 'Disabled'}
                          </div>
                          <div className="text-xs th-faint">
                            {examConfig.negativeMarking ? '-0.25 per wrong answer' : 'No penalty for wrong answers'}
                          </div>
                        </div>
                      </div>
                      {examConfig.negativeMarking ? (
                        <ToggleRight className="w-8 h-8 text-amber-400" />
                      ) : (
                        <ToggleLeft className="w-8 h-8 th-faint" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Start Button */}
                <div className="mt-10 pt-8 border-t th-divider flex gap-4">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="glass th-heading px-6 py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 hover:bg-white/5 transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={loading || examConfig.topics.length === 0}
                    className="flex-1 btn-primary text-white font-semibold py-4 rounded-2xl flex items-center justify-center gap-3 text-lg disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Preparing your exam...
                      </>
                    ) : (
                      <>
                        <Play className="w-6 h-6 fill-current" />
                        Begin Exam
                        <ChevronRight className="w-5 h-5" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </main>

      {/* Security Popup Modal */}
      {showSecurityPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => !loading && setShowSecurityPopup(false)}></div>
          <div className="relative glass rounded-3xl p-6 sm:p-8 max-w-lg w-full animate-slide-up border border-rose-500/20 shadow-2xl shadow-rose-900/20">
            
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-rose-500/20 rounded-xl flex items-center justify-center border border-rose-500/30">
                <Shield className="w-6 h-6 text-rose-400" />
              </div>
              <div>
                <h3 className="text-xl font-display font-bold text-rose-400">Security Check</h3>
                <p className="th-muted text-sm">Please acknowledge before starting</p>
              </div>
            </div>

            <p className="th-body mb-6 text-sm">
              This exam is proctored with a <span className="font-semibold text-rose-400">Zero-Tolerance Anti-Cheat Policy</span>. 
              Violation of any rule will result in immediate termination of the exam.
            </p>

            <ul className="space-y-4 th-muted text-sm mb-8 bg-surface-800/30 p-4 rounded-2xl border border-white/5">
              <li className="flex items-start gap-3">
                <span className="text-rose-400 mt-0.5 shrink-0">✕</span>
                <span>Do not <strong>switch tabs</strong> or open other applications.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-rose-400 mt-0.5 shrink-0">✕</span>
                <span>Do not <strong>minimize the window</strong> or let it lose focus.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-rose-400 mt-0.5 shrink-0">✕</span>
                <span>Do not <strong>exit full-screen mode</strong> (Esc or F11).</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-rose-400 mt-0.5 shrink-0">✕</span>
                <span><strong>Copy, paste, and right-click</strong> are strictly disabled.</span>
              </li>
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              <button 
                type="button"
                onClick={() => setShowSecurityPopup(false)}
                className="px-6 py-3 rounded-xl font-medium th-heading hover:bg-white/5 transition-colors border border-white/10 flex-1"
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                onClick={confirmStartExam}
                disabled={loading}
                className="px-6 py-3 rounded-xl font-semibold bg-rose-500 hover:bg-rose-600 text-white transition-all duration-300 flex items-center justify-center gap-2 flex-[2] shadow-lg shadow-rose-500/25 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    I Understand & Start Exam
                    <ChevronRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SelectExam;
