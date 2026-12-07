import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { CheckCircle, XCircle, MinusCircle, GraduationCap, TrendingUp, RotateCcw, BarChart3 } from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';
import ErrorPopup from '../components/ErrorPopup';
import { saveExamResult as saveToFirestore } from '../services/dbService';

const Results = () => {
  const navigate = useNavigate();
  const { examData, examConfig, resetExam, user, saveExamResult } = useStore();
  const [results, setResults] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [error, setError] = useState(null);
  const savedRef = useRef(false);

  useEffect(() => {
    if (!examData.isExamFinished) {
      navigate('/dashboard');
      return;
    }

    const { questions, answers } = examData;
    let correct = 0;
    let incorrect = 0;
    let unattempted = 0;
    let score = 0;

    // Topic-wise breakdown
    const topicStats = {};

    questions.forEach((q, idx) => {
      const topic = q.topic || 'General';
      if (!topicStats[topic]) {
        topicStats[topic] = { total: 0, correct: 0, incorrect: 0, unattempted: 0 };
      }
      topicStats[topic].total++;

      const userAnswer = answers[idx];
      if (!userAnswer) {
        unattempted++;
        topicStats[topic].unattempted++;
      } else if (userAnswer === q.correct_answer) {
        correct++;
        score += 1;
        topicStats[topic].correct++;
      } else {
        incorrect++;
        topicStats[topic].incorrect++;
        if (examConfig.negativeMarking) {
          score -= 0.25;
        }
      }
    });

    const total = questions.length;
    const attempted = total - unattempted;
    const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
    const percentage = Math.round((Math.max(0, score) / total) * 100);

    const resultData = { total, correct, incorrect, unattempted, attempted, score, accuracy, percentage, topicStats };
    setResults(resultData);

    // Save to history (only once)
    if (!savedRef.current) {
      savedRef.current = true;
      const resultObj = {
        id: Date.now().toString(),
        date: new Date().toISOString(),
        difficulty: examConfig.difficulty,
        topics: examConfig.topics,
        negativeMarking: examConfig.negativeMarking,
        duration: examConfig.duration,
        violated: !!examData.violationReason,
        violationReason: examData.violationReason || null,
        userEmail: user?.email || null,
        userId: user?.uid || null,
        ...resultData,
      };
      
      // Optimistic update to local store
      saveExamResult(resultObj);
      
      if (user?.uid) {
        saveToFirestore(user.uid, resultObj, user.email).then((res) => {
          if (!res.success) {
            console.error("Failed to save to Firestore", res.error);
            setError(res.error || "Failed to save your exam result to the cloud.");
          }
        });
      }
    }
    
    setTimeout(() => setShowDetails(true), 300);
  }, [examData, examConfig, navigate, user]);

  const handleReturnHome = () => {
    resetExam();
    navigate('/dashboard');
  };

  const handleGoToOverview = () => {
    resetExam();
    navigate('/overview'); 
  };

  if (!results) return null;

  const getGrade = () => {
    if (results.percentage >= 90) return { label: 'Outstanding!', emoji: '🏆', color: 'text-amber-400' };
    if (results.percentage >= 75) return { label: 'Excellent!', emoji: '🌟', color: 'text-emerald-400' };
    if (results.percentage >= 50) return { label: 'Good Job!', emoji: '👍', color: 'text-primary-400' };
    if (results.percentage >= 30) return { label: 'Keep Practicing', emoji: '📚', color: 'text-amber-400' };
    return { label: 'Needs Improvement', emoji: '💪', color: 'text-rose-400' };
  };

  const grade = getGrade();

  return (
    <div className="min-h-screen gradient-bg relative overflow-hidden">
      {/* Background Orbs */}
      <div className="orb w-96 h-96 bg-primary-600 top-[-10%] left-[20%] animate-pulse-slow"></div>
      <div className="orb w-80 h-80 bg-emerald-600 bottom-[10%] right-[-5%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      {/* Navigation */}
      <nav className="relative z-10 px-6 py-4 flex justify-between items-center">
        <Logo size="md" />
        <ThemeToggle />
      </nav>

      <main className="relative z-10 max-w-4xl mx-auto px-6 py-6 md:py-10">
        {/* Header */}
        <div className="text-center mb-10 animate-slide-up">
          <div className="text-6xl mb-4">{grade.emoji}</div>
          <h1 className="text-4xl md:text-5xl font-display font-bold th-heading mb-3">{grade.label}</h1>
          <p className="th-muted text-lg">Here's your detailed performance report</p>
        </div>

        {/* Score Hero Card */}
        <div className={`glass rounded-3xl p-8 md:p-10 mb-8 text-center transition-all duration-700 ${showDetails ? 'animate-slide-up' : 'opacity-0'}`}>
          <div className="relative inline-block mb-6">
            {/* Score Circle */}
            <svg className="w-44 h-44 transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(99, 102, 241, 0.1)" strokeWidth="8" />
              <circle 
                cx="50" 
                cy="50" 
                r="42" 
                fill="none" 
                stroke="url(#scoreGradient)" 
                strokeWidth="8" 
                strokeLinecap="round"
                strokeDasharray={`${results.percentage * 2.64} ${264 - results.percentage * 2.64}`}
                className="transition-all duration-1000 ease-out"
                style={{ transitionDelay: '0.5s' }}
              />
              <defs>
                <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#a78bfa" />
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <div className="text-4xl font-display font-bold th-heading">{results.score.toFixed(results.score % 1 === 0 ? 0 : 2)}</div>
              <div className="th-faint text-sm font-medium">out of {results.total}</div>
            </div>
          </div>

          <div className="flex items-center justify-center gap-8 text-sm">
            <div>
              <div className="text-2xl font-display font-bold gradient-text">{results.percentage}%</div>
              <div className="th-faint">Score</div>
            </div>
            <div className="h-10 w-px th-divider-strong border-l"></div>
            <div>
              <div className="text-2xl font-display font-bold text-emerald-400">{results.accuracy}%</div>
              <div className="th-faint">Accuracy</div>
            </div>
            <div className="h-10 w-px th-divider-strong border-l"></div>
            <div>
              <div className="text-2xl font-display font-bold text-primary-400">{results.attempted}</div>
              <div className="th-faint">Attempted</div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 mb-8 transition-all duration-700 ${showDetails ? 'animate-slide-up-delayed' : 'opacity-0'}`}>
          {/* Correct */}
          <div className="glass rounded-2xl p-6 flex items-center gap-4 card-hover">
            <div className="w-14 h-14 bg-emerald-500/15 border border-emerald-500/20 rounded-2xl flex items-center justify-center shrink-0">
              <CheckCircle className="w-7 h-7 text-emerald-400" />
            </div>
            <div>
              <div className="text-3xl font-display font-bold text-emerald-400">{results.correct}</div>
              <div className="th-muted text-sm font-medium">Correct Answers</div>
            </div>
          </div>

          {/* Incorrect */}
          <div className="glass rounded-2xl p-6 flex items-center gap-4 card-hover">
            <div className="w-14 h-14 bg-rose-500/15 border border-rose-500/20 rounded-2xl flex items-center justify-center shrink-0">
              <XCircle className="w-7 h-7 text-rose-400" />
            </div>
            <div>
              <div className="text-3xl font-display font-bold text-rose-400">{results.incorrect}</div>
              <div className="th-muted text-sm font-medium">Incorrect Answers</div>
            </div>
          </div>

          {/* Unattempted */}
          <div className="glass rounded-2xl p-6 flex items-center gap-4 card-hover">
            <div className="w-14 h-14 bg-surface-500/15 border border-surface-500/20 rounded-2xl flex items-center justify-center shrink-0">
              <MinusCircle className="w-7 h-7 th-muted" />
            </div>
            <div>
              <div className="text-3xl font-display font-bold th-body">{results.unattempted}</div>
              <div className="th-muted text-sm font-medium">Unattempted</div>
            </div>
          </div>
        </div>

        {/* Scoring Breakdown */}
        <div className={`glass rounded-2xl p-6 mb-8 transition-all duration-700 ${showDetails ? 'animate-slide-up-delayed-2' : 'opacity-0'}`}>
          <h3 className="text-lg font-display font-semibold th-heading mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary-400" />
            Scoring Breakdown
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center py-2 border-b th-divider">
              <span className="th-muted">Correct × +1.00</span>
              <span className="text-emerald-400 font-mono font-bold">+{results.correct}.00</span>
            </div>
            {examConfig.negativeMarking && (
              <div className="flex justify-between items-center py-2 border-b th-divider">
                <span className="th-muted">Incorrect × -0.25</span>
                <span className="text-rose-400 font-mono font-bold">-{(results.incorrect * 0.25).toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between items-center py-2 border-b th-divider">
              <span className="th-muted">Unattempted × 0.00</span>
              <span className="th-faint font-mono font-bold">0.00</span>
            </div>
            <div className="flex justify-between items-center py-3">
              <span className="th-heading font-semibold">Final Score</span>
              <span className="gradient-text font-display font-bold text-xl">{results.score.toFixed(2)} / {results.total}</span>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <button 
            onClick={handleGoToOverview}
            className="glass th-heading px-8 py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 text-lg card-hover"
          >
            <BarChart3 className="w-5 h-5 text-primary-400" />
            View Progress
          </button>
          <button 
            onClick={handleReturnHome}
            className="btn-primary text-white px-8 py-4 rounded-2xl font-semibold flex items-center justify-center gap-3 text-lg"
          >
            <RotateCcw className="w-5 h-5" />
            Take Another Test
          </button>
        </div>
      </main>

      <ErrorPopup
        error={error}
        title="Failed to Save Result"
        onClose={() => setError(null)}
      />
    </div>
  );
};

export default Results;
