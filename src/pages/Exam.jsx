import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { Clock, AlertTriangle, ChevronRight, ChevronLeft, Send, GraduationCap, Shield, Ban } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const Exam = () => {
  const navigate = useNavigate();
  const { examData, setExamData, setAnswer, examConfig } = useStore();
  const [violated, setViolated] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const hasSubmittedRef = useRef(false);

  const { questions, currentQuestionIndex, answers, timeRemaining, isExamActive } = examData;

  // Instant auto-submit - no second chances
  const handleSubmit = useCallback((reason = 'manual') => {
    if (hasSubmittedRef.current) return; // Prevent double submit
    hasSubmittedRef.current = true;

    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => { });
    }

    if (reason !== 'manual') {
      setViolated(true);
      // Store violation reason for the results page
      setExamData({
        isExamActive: false,
        isExamFinished: true,
        violationReason: reason
      });
      // Small delay so the user sees the violation message
      setTimeout(() => {
        navigate('/results');
      }, 2000);
    } else {
      setExamData({ isExamActive: false, isExamFinished: true });
      navigate('/results');
    }
  }, [navigate, setExamData]);

  // === ZERO-TOLERANCE ANTI-CHEAT SYSTEM ===
  useEffect(() => {
    if (!isExamActive || questions.length === 0) {
      if (!hasSubmittedRef.current) {
        navigate('/dashboard');
      }
      return;
    }

    // 1. Force Full Screen
    const elem = document.documentElement;
    if (elem.requestFullscreen) {
      elem.requestFullscreen().catch((err) => {
        console.log("Fullscreen error:", err.message);
      });
    }

    // 2. Tab switch detection — INSTANT SUBMIT
    const handleVisibilityChange = () => {
      if (document.hidden && !hasSubmittedRef.current) {
        handleSubmit('You switched tabs or minimized the window. Exam auto-submitted.');
      }
    };

    // 3. Window blur detection — INSTANT SUBMIT (catches Alt+Tab, clicking outside)
    const handleWindowBlur = () => {
      if (!hasSubmittedRef.current) {
        handleSubmit('Window lost focus. Exam auto-submitted.');
      }
    };

    // 4. Fullscreen exit detection — INSTANT SUBMIT (catches Esc key, F11)
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && !hasSubmittedRef.current) {
        handleSubmit('You exited full-screen mode. Exam auto-submitted.');
      }
    };

    // 5. Disable right-click
    const handleContextMenu = (e) => {
      e.preventDefault();
    };

    // 6. Disable keyboard shortcuts (Ctrl+C, Ctrl+V, Ctrl+A, Ctrl+U, F12, PrintScreen)
    const handleKeyDown = (e) => {
      // Block Ctrl shortcuts
      if (e.ctrlKey && ['c', 'v', 'a', 'u', 'p', 's'].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
      // Block F12 (DevTools)
      if (e.key === 'F12') {
        e.preventDefault();
      }
      // Block PrintScreen
      if (e.key === 'PrintScreen') {
        e.preventDefault();
      }
      // Block Escape (we handle via fullscreen change)
      if (e.key === 'Escape') {
        e.preventDefault();
      }
    };

    // 7. Timer countdown
    const timer = setInterval(() => {
      const currentTime = useStore.getState().examData.timeRemaining;
      if (currentTime <= 1) {
        clearInterval(timer);
        if (!hasSubmittedRef.current) {
          handleSubmit('Time expired. Exam auto-submitted.');
        }
      } else {
        setExamData({ timeRemaining: currentTime - 1 });
      }
    }, 1000);

    // Attach all event listeners
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isExamActive, navigate, questions.length, setExamData, handleSubmit]);

  const handleCopyPaste = (e) => {
    e.preventDefault();
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const answeredCount = Object.keys(answers).length;
  const progressPercent = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;
  const currentQuestion = questions[currentQuestionIndex];

  // === VIOLATION SCREEN ===
  if (violated) {
    return (
      <div className="min-h-screen gradient-bg flex items-center justify-center p-6">
        <div className="glass rounded-3xl p-10 max-w-lg w-full text-center animate-slide-up">
          <div className="w-24 h-24 bg-rose-500/15 rounded-full flex items-center justify-center mx-auto mb-6 border-2 border-rose-500/30">
            <Ban className="w-12 h-12 text-rose-400" />
          </div>
          <h1 className="text-3xl font-display font-bold text-rose-400 mb-4">Exam Terminated</h1>
          <p className="th-muted text-lg mb-2">Security Violation Detected</p>
          <p className="th-faint text-sm mb-6">
            Your exam has been automatically submitted due to a security policy violation.
            No second chances are given.
          </p>
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 mb-8">
            <p className="text-rose-400 text-sm font-medium">
              {examData.violationReason || 'Policy violation detected.'}
            </p>
          </div>
          <p className="th-faint text-xs">Redirecting to results...</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const isUrgent = timeRemaining < 60;
  const isWarning = timeRemaining < 300 && !isUrgent;

  // Get topic badge color
  const topicColors = {
    'Quantitative': 'bg-primary-500/20 text-primary-400 border-primary-500/30',
    'Mathematics': 'bg-primary-500/20 text-primary-400 border-primary-500/30',
    'Politics': 'bg-primary-500/20 text-primary-400 border-primary-500/30',
    'Physics': 'bg-primary-500/20 text-primary-400 border-primary-500/30',

    'Logical': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'History': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'General Knowledge': 'bg-amber-500/20 text-amber-400 border-amber-500/30',

    'Verbal': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    'Geography': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    'Science & Nature': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',

    'Technical': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    'Computers': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    'Biology': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  };

  return (
    <div
      className="min-h-screen gradient-bg select-none flex flex-col anti-cheat-secure"
      onCopy={handleCopyPaste}
      onPaste={handleCopyPaste}
      onCut={handleCopyPaste}
      onDragStart={handleCopyPaste}
    >
      {/* Header */}
      <header className="glass border-b th-divider px-6 py-3 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Logo size="sm" />
            <div className="h-6 w-px bg-surface-600/50"></div>
            <div className="hidden sm:flex items-center gap-2 text-sm font-medium bg-primary-500/10 px-3 py-1 rounded-lg border border-primary-500/20">
              <GraduationCap className="w-4 h-4 text-primary-400" />
              <span className="text-primary-300">{examConfig.targetExam || 'Placement Aptitude'}</span>
            </div>
            <div className="h-6 w-px bg-surface-600/50 hidden sm:block"></div>
            <div className="th-muted text-sm font-medium">
              <span className="th-heading font-semibold">{currentQuestionIndex + 1}</span>
              <span className="mx-1">/</span>
              <span>{questions.length}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Progress */}
            <div className="hidden md:flex items-center gap-3 mr-2">
              <div className="text-xs th-muted">{answeredCount} answered</div>
              <div className="w-32 h-1.5 bg-surface-800/50 rounded-full overflow-hidden">
                <div
                  className="h-full gradient-primary rounded-full transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Zero-tolerance badge */}
            <div className="hidden sm:flex items-center gap-1.5 text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-1.5 rounded-lg font-medium text-xs">
              <Shield className="w-3.5 h-3.5" />
              Proctored
            </div>

            <ThemeToggle />

            {/* Timer */}
            <div className={`flex items-center gap-2 font-mono text-base font-bold px-4 py-2 rounded-xl transition-all duration-300 ${isUrgent
                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 animate-pulse'
                : isWarning
                  ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                  : 'glass-light th-heading'
              }`}>
              <Clock className="w-4 h-4" />
              {formatTime(timeRemaining)}
            </div>

            <button
              onClick={() => setShowSubmitModal(true)}
              className="btn-primary text-white px-5 py-2 rounded-xl font-medium text-sm flex items-center gap-2"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Submit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Question Navigator Dots */}
      <div className="glass-light border-b th-divider px-6 py-3">
        <div className="max-w-7xl mx-auto flex items-center gap-1.5 overflow-x-auto pb-1">
          {questions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => setExamData({ currentQuestionIndex: idx })}
              title={q.topic}
              className={`w-8 h-8 rounded-lg text-xs font-semibold flex-shrink-0 transition-all duration-200 ${idx === currentQuestionIndex
                  ? 'gradient-primary text-white shadow-lg shadow-primary-500/30 scale-110'
                  : answers[idx]
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'glass-light th-faint hover:th-body'
                }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-6 md:p-10 flex flex-col animate-fade-in">
        <div className="glass rounded-3xl p-8 md:p-10 flex-1 flex flex-col">
          {/* Question Number Badge & Topic */}
          <div className="flex items-center gap-3 mb-6">
            <span className="gradient-primary text-white text-xs font-bold px-3 py-1 rounded-full">
              Q{currentQuestionIndex + 1}
            </span>
            {currentQuestion.topic && (
              <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${topicColors[currentQuestion.topic] || 'glass-light th-muted'}`}>
                {currentQuestion.topic}
              </span>
            )}
            <div className="h-px flex-1 th-divider border-t"></div>
            <span className="text-emerald-400 font-medium text-xs bg-emerald-500/10 px-2 py-1 rounded-md border border-emerald-500/20">
              +1 mark
            </span>
          </div>

          {/* Question Text */}
          <h2
            className="text-xl md:text-2xl font-medium th-heading leading-relaxed mb-10"
            dangerouslySetInnerHTML={{ __html: currentQuestion.question }}
          />

          {/* Options */}
          <div className="space-y-3 flex-1">
            {currentQuestion.options.map((option, idx) => {
              const isSelected = answers[currentQuestionIndex] === option;
              const letters = ['A', 'B', 'C', 'D'];
              return (
                <label
                  key={idx}
                  className={`flex items-center p-4 md:p-5 rounded-2xl cursor-pointer transition-all duration-300 group ${isSelected
                      ? 'bg-primary-500/15 border border-primary-500/40 shadow-lg shadow-primary-500/10'
                      : 'glass-light hover:bg-primary-500/5'
                    }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-4 text-sm font-bold transition-all duration-300 shrink-0 ${isSelected
                      ? 'gradient-primary text-white shadow-lg shadow-primary-500/30'
                      : 'glass-light th-muted group-hover:th-heading'
                    }`}>
                    {letters[idx]}
                  </div>
                  <span
                    className={`text-base md:text-lg transition-colors duration-300 ${isSelected ? 'th-heading font-medium' : 'th-body group-hover:th-heading'}`}
                    dangerouslySetInnerHTML={{ __html: option }}
                  />
                  <input
                    type="radio"
                    name={`question-${currentQuestionIndex}`}
                    className="sr-only"
                    value={option}
                    checked={isSelected}
                    onChange={() => setAnswer(currentQuestionIndex, option)}
                  />
                </label>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="flex justify-between mt-10 pt-6 border-t th-divider">
            <button
              onClick={() => setExamData({ currentQuestionIndex: currentQuestionIndex - 1 })}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium th-muted hover:th-heading hover:bg-white/5 disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-300"
            >
              <ChevronLeft className="w-5 h-5" />
              Previous
            </button>

            {currentQuestionIndex < questions.length - 1 ? (
              <button
                onClick={() => setExamData({ currentQuestionIndex: currentQuestionIndex + 1 })}
                className="flex items-center gap-2 px-5 py-3 rounded-xl font-medium bg-primary-500/10 text-primary-400 hover:bg-primary-500/20 transition-all duration-300"
              >
                Next
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={() => setShowSubmitModal(true)}
                className="btn-primary text-white px-6 py-3 rounded-xl font-medium flex items-center gap-2"
              >
                <Send className="w-4 h-4" />
                Finish Exam
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Custom Submit Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-surface-900/40 backdrop-blur-sm" onClick={() => setShowSubmitModal(false)}></div>
          <div className="relative glass-light rounded-3xl p-6 sm:p-8 max-w-sm w-full animate-slide-up shadow-2xl">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 bg-primary-500/20 rounded-xl flex items-center justify-center border border-primary-500/30">
                <Send className="w-6 h-6 text-primary-400" />
              </div>
              <div>
                <h3 className="text-xl font-display font-bold th-heading">Submit Exam?</h3>
              </div>
            </div>
            <p className="th-body mb-8 text-sm leading-relaxed">
              Are you sure you want to submit? This action cannot be undone and you will not be able to change your answers.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="px-6 py-3 rounded-xl font-medium th-heading hover:bg-primary-500/10 transition-colors border th-divider-strong flex-1"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  setShowSubmitModal(false);
                  handleSubmit('manual');
                }}
                className="px-6 py-3 rounded-xl font-semibold btn-primary text-white transition-all duration-300 flex items-center justify-center gap-2 flex-1 shadow-lg shadow-primary-500/25"
              >
                Submit Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Exam;
