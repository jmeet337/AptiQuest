import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { logoutUser } from '../services/authService';
import { subscribeToUserExams } from '../services/dbService';
import { 
  LogOut, Play, BarChart3, TrendingUp, BookOpen, Clock, 
  CheckCircle, Award, Target, Calendar, ChevronRight, Activity, Zap
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';
import ErrorPopup from '../components/ErrorPopup';

const Dashboard = () => {
  const navigate = useNavigate();
  const { setUser, user, examHistory, setExamHistory } = useStore();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [errorInfo, setErrorInfo] = useState(null);

  // Real-time Firestore live listener
  useEffect(() => {
    let unsubscribe = () => {};
    if (user?.uid) {
      unsubscribe = subscribeToUserExams(user.uid, (data, error) => {
        if (!error && Array.isArray(data)) {
          setExamHistory(data);
        } else if (error) {
          setErrorInfo({
            title: 'Sync Error',
            message: error.message || 'Could not load your exam history from the server.'
          });
        }
      });
    } else {
      setExamHistory([]);
    }
    return () => unsubscribe();
  }, [user?.uid, setExamHistory]);

  const handleLogout = async () => {
    const result = await logoutUser();
    if (result?.error) {
      setErrorInfo({ title: 'Logout Failed', message: result.error });
      return;
    }
    setUser(null);
    setExamHistory([]);
    navigate('/');
  };

  // --- Real-Time Analytics Calculations ---
  const totalExams = examHistory.length;
  const totalQuestionsAttempted = examHistory.reduce((acc, curr) => acc + (curr.attempted || 0), 0);
  const totalCorrect = examHistory.reduce((acc, curr) => acc + (curr.correct || 0), 0);
  const overallAccuracy = totalQuestionsAttempted > 0 ? Math.round((totalCorrect / totalQuestionsAttempted) * 100) : 0;
  
  // Best exam logic
  const bestExam = examHistory.reduce((prev, current) => {
    const prevScore = Number(prev.percentage ?? (prev.score || 0));
    const currScore = Number(current.percentage ?? (current.score || 0));
    return currScore > prevScore ? current : prev;
  }, { percentage: 0 });

  // Average score
  const totalScoreSum = examHistory.reduce((acc, curr) => acc + Number(curr.percentage ?? (curr.score || 0)), 0);
  const averageScore = totalExams > 0 ? Math.round(totalScoreSum / totalExams) : 0;

  // Real-time topic accuracy list
  const topicAccuracyList = useMemo(() => {
    const topicStats = {};
    examHistory.forEach(exam => {
      if (exam.topicStats) {
        Object.entries(exam.topicStats).forEach(([t, s]) => {
          if (!topicStats[t]) topicStats[t] = { total: 0, correct: 0 };
          topicStats[t].total += (s.total || 0);
          topicStats[t].correct += (s.correct || 0);
        });
      } else if (Array.isArray(exam.topics)) {
        exam.topics.forEach(t => {
          if (!topicStats[t]) topicStats[t] = { total: 0, correct: 0 };
        });
      }
    });

    // Default core topics if no data
    if (Object.keys(topicStats).length === 0) {
      ['Quantitative', 'Logical', 'Verbal', 'Technical'].forEach(t => {
        topicStats[t] = { total: 0, correct: 0 };
      });
    }

    return Object.entries(topicStats)
      .map(([topic, stats]) => ({
        topic,
        accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
        total: stats.total
      }))
      .slice(0, 4);
  }, [examHistory]);

  // Mini Sparkline Data for Recent Score Trend
  const sparklinePoints = useMemo(() => {
    if (examHistory.length === 0) return [];
    return [...examHistory]
      .reverse()
      .slice(-6)
      .map((e, idx) => ({
        idx,
        score: Math.max(0, Number(e.percentage ?? (e.score || 0))),
        label: `#${idx + 1}`
      }));
  }, [examHistory]);

  const formatRelativeTime = (isoString) => {
    if (!isoString) return 'Just now';
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);

    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;

    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDate = (isoString) => {
    const d = new Date(isoString);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <div className="min-h-screen gradient-bg relative overflow-hidden">
      <div className="orb w-96 h-96 bg-primary-600 top-[-5%] right-[10%] animate-pulse-slow"></div>
      <div className="orb w-72 h-72 bg-emerald-600 bottom-[10%] left-[-5%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      {/* Navigation */}
      <nav className="relative z-10 glass border-b th-divider">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Logo />
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <div className="hidden md:flex items-center gap-2 glass-light rounded-full px-4 py-2 border border-emerald-500/20">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="th-body text-sm font-medium">{user?.email || 'Student'}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 th-muted hover:th-heading px-4 py-2 rounded-xl hover:bg-primary-500/10 transition-all duration-300"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline text-sm">Logout</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row gap-8">
        
        {/* Sidebar */}
        <aside className="w-full md:w-64 shrink-0 animate-slide-up">
          <div className="glass rounded-3xl p-4 sticky top-6">
            <div className="mb-6 px-4 pt-2">
              <h2 className="font-display font-bold text-xl th-heading">Student Portal</h2>
              <p className="text-xs th-muted">Welcome back</p>
            </div>
            
            <div className="space-y-2 mb-8">
              <button 
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'overview' ? 'bg-primary-500/20 text-primary-400 font-semibold shadow-sm' : 'th-muted hover:bg-primary-500/10 hover:th-heading font-medium'}`}
              >
                <BarChart3 className="w-5 h-5" />
                Overview
              </button>
              <button 
                onClick={() => navigate('/overview')}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 th-muted hover:bg-primary-500/10 hover:th-heading font-medium"
              >
                <TrendingUp className="w-5 h-5" />
                My Performance
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'history' ? 'bg-primary-500/20 text-primary-400 font-semibold' : 'th-muted hover:bg-primary-500/10 hover:th-heading font-medium'}`}
              >
                <BookOpen className="w-5 h-5" />
                Applied Exams
              </button>
            </div>

            <div className="pt-6 border-t th-divider px-2">
              <button 
                onClick={() => navigate('/select-exam')}
                className="w-full btn-primary text-white font-semibold py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-primary-500/25"
              >
                <Play className="w-5 h-5 fill-current" />
                Start New Exam
              </button>
            </div>
          </div>
        </aside>

        {/* Content Area */}
        <section className="flex-1 animate-slide-up-delayed">
          <>
            {/* === OVERVIEW TAB === */}
            {activeTab === 'overview' && (
              <div>
                {/* Header with Analytics Shortcut */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <h1 className="text-3xl font-display font-bold th-heading">Overview</h1>

                  <button 
                    onClick={() => navigate('/overview')}
                    className="inline-flex items-center gap-2 text-xs font-semibold th-muted hover:text-primary-400 hover:bg-primary-500/10 px-4 py-2 rounded-xl transition-all self-start sm:self-auto glass-light border th-divider"
                  >
                    <TrendingUp className="w-4 h-4 text-primary-400" />
                    Detailed Performance
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                
                {/* Metric Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  <div className="glass rounded-2xl p-5 card-hover">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-9 h-9 rounded-xl bg-primary-500/20 flex items-center justify-center">
                        <Target className="w-4 h-4 text-primary-400" />
                      </div>
                      <span className="th-muted text-xs font-medium">Total Exams</span>
                    </div>
                    <div className="text-3xl font-display font-bold th-heading">{totalExams}</div>
                  </div>
                  
                  <div className="glass rounded-2xl p-5 card-hover">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-9 h-9 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                        <CheckCircle className="w-4 h-4 text-emerald-400" />
                      </div>
                      <span className="th-muted text-xs font-medium">Overall Accuracy</span>
                    </div>
                    <div className="text-3xl font-display font-bold text-emerald-400">{overallAccuracy}%</div>
                  </div>
                  
                  <div className="glass rounded-2xl p-5 card-hover">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-9 h-9 rounded-xl bg-amber-500/20 flex items-center justify-center">
                        <Award className="w-4 h-4 text-amber-400" />
                      </div>
                      <span className="th-muted text-xs font-medium">Best Score</span>
                    </div>
                    <div className="text-3xl font-display font-bold text-amber-400">
                      {bestExam.percentage > 0 ? `${bestExam.percentage}%` : (bestExam.score > 0 ? `${bestExam.score}` : '-')}
                    </div>
                  </div>

                  <div className="glass rounded-2xl p-5 card-hover">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-9 h-9 rounded-xl bg-purple-500/20 flex items-center justify-center">
                        <Zap className="w-4 h-4 text-purple-400" />
                      </div>
                      <span className="th-muted text-xs font-medium">Average Score</span>
                    </div>
                    <div className="text-3xl font-display font-bold text-purple-400">
                      {averageScore > 0 ? `${averageScore}%` : '-'}
                    </div>
                  </div>
                </div>

                {/* Real-Time Live Visual Row */}
                {examHistory.length > 0 && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    {/* Live Score Trend Mini-Sparkline */}
                    <div className="glass rounded-3xl p-6 border th-divider">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-primary-400" />
                          <h3 className="font-display font-semibold th-heading text-sm">Real-Time Score Trend</h3>
                        </div>
                        <span className="text-xs th-faint">Last {sparklinePoints.length} attempts</span>
                      </div>
                      
                      <div className="h-28 w-full flex items-center justify-center">
                        {sparklinePoints.length >= 2 ? (
                          <svg viewBox="0 0 300 70" className="w-full h-full overflow-visible">
                            <defs>
                              <linearGradient id="dashTrendGrad" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                              </linearGradient>
                            </defs>
                            {/* Area fill */}
                            <polygon 
                              points={`15,65 ${sparklinePoints.map((p, i) => `${15 + i * (270 / (sparklinePoints.length - 1))},${60 - (p.score / 100) * 50}`).join(' ')} 285,65`} 
                              fill="url(#dashTrendGrad)" 
                            />
                            {/* Line */}
                            <polyline
                              fill="none"
                              stroke="#6366f1"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={sparklinePoints.map((p, i) => `${15 + i * (270 / (sparklinePoints.length - 1))},${60 - (p.score / 100) * 50}`).join(' ')}
                            />
                            {/* Nodes */}
                            {sparklinePoints.map((p, i) => {
                              const cx = 15 + i * (270 / (sparklinePoints.length - 1));
                              const cy = 60 - (p.score / 100) * 50;
                              return (
                                <g key={i}>
                                  <circle cx={cx} cy={cy} r="4" fill="#a78bfa" stroke="#1e1b4b" strokeWidth="2" />
                                  <text x={cx} y={cy - 7} fill="#a78bfa" fontSize="8" fontWeight="bold" textAnchor="middle">
                                    {p.score}%
                                  </text>
                                </g>
                              );
                            })}
                          </svg>
                        ) : (
                          <div className="text-center th-muted text-xs flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-primary-400"></span>
                            First exam recorded: <strong className="th-heading">{sparklinePoints[0]?.score || 0}%</strong>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Live Topic Accuracy Progress Bars */}
                    <div className="glass rounded-3xl p-6 border th-divider">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-emerald-400" />
                          <h3 className="font-display font-semibold th-heading text-sm">Topic Accuracy</h3>
                        </div>
                        <span className="text-xs th-faint">Live Breakdown</span>
                      </div>
                      
                      <div className="space-y-3">
                        {topicAccuracyList.map((item, i) => (
                          <div key={i}>
                            <div className="flex justify-between items-center text-xs mb-1">
                              <span className="th-body font-medium">{item.topic}</span>
                              <span className="th-heading font-bold">{item.accuracy}%</span>
                            </div>
                            <div className="w-full h-1.5 bg-surface-800/50 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-700 ${
                                  item.accuracy >= 75 ? 'bg-emerald-500' :
                                  item.accuracy >= 50 ? 'bg-amber-500' : 'bg-primary-500'
                                }`}
                                style={{ width: `${Math.max(4, item.accuracy)}%` }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Recent Activity List with Live Real-Time Timestamps */}
                {examHistory.length === 0 ? (
                  <div className="glass rounded-3xl p-10 text-center flex flex-col items-center">
                    <div className="w-16 h-16 glass-light rounded-full flex items-center justify-center mb-4">
                      <BookOpen className="w-8 h-8 th-muted" />
                    </div>
                    <h3 className="text-xl font-display font-semibold th-heading mb-2">No Exams Taken Yet</h3>
                    <p className="th-muted mb-6">Start your first assessment to track your real-time progress here.</p>
                    <button 
                      onClick={() => navigate('/select-exam')}
                      className="btn-primary text-white px-6 py-3 rounded-xl font-medium inline-flex items-center gap-2"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      Take an Exam
                    </button>
                  </div>
                ) : (
                  <div className="glass rounded-3xl p-6 border th-divider">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-primary-400" />
                        <h3 className="font-display font-semibold th-heading text-lg">Recent Activity</h3>
                      </div>
                      <span className="text-xs th-faint">Live Activity Feed</span>
                    </div>
                    
                    <div className="space-y-3">
                      {examHistory.slice(0, 5).map((exam, i) => (
                        <div 
                          key={exam.id || i} 
                          onClick={() => navigate('/overview')}
                          className="glass-light p-4 rounded-2xl flex items-center justify-between border th-divider-strong card-hover cursor-pointer group"
                        >
                          <div className="flex items-center gap-4">
                            <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border ${
                              exam.violated ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-primary-500/10 border-primary-500/20 text-primary-400'
                            }`}>
                              <Clock className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold th-heading text-sm group-hover:text-primary-400 transition-colors">
                                  {exam.topics ? exam.topics.join(', ') : 'Aptitude Test'}
                                </h4>
                                {exam.violated ? (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                    Terminated
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    Completed
                                  </span>
                                )}
                              </div>
                              <div className="text-xs th-muted flex items-center gap-3 mt-1.5 flex-wrap">
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3 th-faint" />
                                  {formatRelativeTime(exam.date || exam.createdAt)}
                                </span>
                                <span>•</span>
                                <span>{exam.total || 0} Questions</span>
                                <span>•</span>
                                <span>Accuracy: {exam.accuracy || 0}%</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right pl-4">
                            <div className={`font-display font-bold text-xl ${
                              (exam.percentage || 0) >= 75 ? 'text-emerald-400' :
                              (exam.percentage || 0) >= 50 ? 'text-amber-400' : 'text-rose-400'
                            }`}>
                              {exam.percentage || 0}%
                            </div>
                            <div className="text-xs th-faint">Score</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* === APPLIED EXAMS TAB === */}
            {activeTab === 'history' && (
              <div>
                <h1 className="text-3xl font-display font-bold th-heading mb-6">Applied Exams</h1>
                
                <div className="glass rounded-3xl overflow-hidden border th-divider">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="glass-light border-b th-divider">
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Date</th>
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Topics</th>
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Status</th>
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Questions</th>
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Penalty</th>
                          <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider text-right">Score</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y th-divider">
                        {examHistory.length === 0 ? (
                          <tr>
                            <td colSpan="6" className="p-8 text-center th-muted">No exams taken yet.</td>
                          </tr>
                        ) : (
                          examHistory.map((exam, i) => (
                            <tr key={exam.id || i} className="hover:bg-primary-500/10 transition-colors">
                              <td className="p-4 th-body text-sm whitespace-nowrap">{formatDate(exam.date || exam.createdAt)}</td>
                              <td className="p-4 th-heading font-medium text-sm max-w-xs truncate">
                                {exam.topics ? exam.topics.join(', ') : 'Mixed'}
                              </td>
                              <td className="p-4 text-xs">
                                {exam.violated ? (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">
                                    Terminated
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                    Completed
                                  </span>
                                )}
                              </td>
                              <td className="p-4 th-muted text-sm">{exam.total || 0} Qs</td>
                              <td className="p-4 text-sm">
                                {exam.negativeMarking ? (
                                  <span className="text-amber-400 bg-amber-500/10 px-2 py-1 rounded-md text-xs font-medium border border-amber-500/20">-0.25</span>
                                ) : (
                                  <span className="th-faint px-2 py-1 text-xs">None</span>
                                )}
                              </td>
                              <td className="p-4 text-right">
                                <span className={`font-display font-bold ${
                                  (exam.percentage || 0) >= 75 ? 'text-emerald-400' :
                                  (exam.percentage || 0) >= 50 ? 'text-amber-400' : 'text-rose-400'
                                }`}>
                                  {exam.percentage || 0}%
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        </section>
      </main>

      <ErrorPopup
        error={errorInfo?.message}
        title={errorInfo?.title}
        onClose={() => setErrorInfo(null)}
      />
    </div>
  );
};

export default Dashboard;
