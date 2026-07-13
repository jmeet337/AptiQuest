import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { logoutUser } from '../services/authService';
import { subscribeToUserExams } from '../services/dbService';
import { 
  LogOut, Play, BarChart3, TrendingUp, BookOpen, Clock, 
  CheckCircle, XCircle, Award, Target, Calendar
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const Dashboard = () => {
  const navigate = useNavigate();
  const { setUser, user, examHistory, setExamHistory } = useStore();
  
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    let unsubscribe = () => {};
    if (user?.uid) {
      unsubscribe = subscribeToUserExams(user.uid, (data, error) => {
        if (!error && data) {
          // Merge local examHistory with Firestore data to ensure optimistic updates aren't lost
          const currentHistory = useStore.getState().examHistory || [];
          const map = new Map();
          
          // Add local history first
          currentHistory.forEach(ex => {
            if (ex && ex.id) map.set(ex.id, ex);
          });
          
          // Add/overwrite with Firestore data (which is the ultimate source of truth if it exists)
          data.forEach(ex => {
            if (ex && ex.id) map.set(ex.id, ex);
          });
          
          // Convert map back to array and sort descending by ID
          const merged = Array.from(map.values()).sort((a, b) => Number(b.id) - Number(a.id));
          
          // Only update if there's an actual change in length or top ID to prevent infinite re-renders
          const currentTopId = currentHistory.length > 0 ? currentHistory[0].id : null;
          const newTopId = merged.length > 0 ? merged[0].id : null;
          
          if (merged.length !== currentHistory.length || currentTopId !== newTopId) {
             setExamHistory(merged);
          }
        }
      });
    }
    return () => unsubscribe();
  }, [user, setExamHistory]);

  const handleLogout = async () => {
    await logoutUser();
    setUser(null);
    navigate('/');
  };

  // --- Calculate Analytics ---
  const totalExams = examHistory.length;
  const totalQuestionsAttempted = examHistory.reduce((acc, curr) => acc + (curr.attempted || 0), 0);
  const totalCorrect = examHistory.reduce((acc, curr) => acc + (curr.correct || 0), 0);
  const overallAccuracy = totalQuestionsAttempted > 0 ? Math.round((totalCorrect / totalQuestionsAttempted) * 100) : 0;
  
  // Best exam logic
  const bestExam = examHistory.reduce((prev, current) => {
    return (prev.percentage > current.percentage) ? prev : current;
  }, { percentage: 0 });

  // Performance by Topic (aggregate topicStats across all exams)
  const aggregatedTopicStats = {};
  examHistory.forEach(exam => {
    if (exam.topicStats) {
      Object.entries(exam.topicStats).forEach(([topic, stats]) => {
        if (!aggregatedTopicStats[topic]) {
          aggregatedTopicStats[topic] = { total: 0, correct: 0 };
        }
        aggregatedTopicStats[topic].total += stats.total;
        aggregatedTopicStats[topic].correct += stats.correct;
      });
    }
  });

  const performanceData = Object.entries(aggregatedTopicStats).map(([topic, stats]) => {
    return {
      topic,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0
    };
  }).sort((a, b) => b.accuracy - a.accuracy);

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
            <div className="hidden md:flex items-center gap-2 glass-light rounded-full px-4 py-2">
              <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
              <span className="th-body text-sm">{user?.email || 'Student'}</span>
            </div>
            <button 
              onClick={handleLogout}
              className="flex items-center gap-2 th-muted hover:th-heading px-4 py-2 rounded-xl hover:bg-white/5 transition-all duration-300"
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
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'overview' ? 'bg-primary-500/20 text-primary-400 font-semibold' : 'th-muted hover:bg-white/5 hover:th-heading font-medium'}`}
              >
                <BarChart3 className="w-5 h-5" />
                Overview
              </button>
              <button 
                onClick={() => setActiveTab('performance')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'performance' ? 'bg-primary-500/20 text-primary-400 font-semibold' : 'th-muted hover:bg-white/5 hover:th-heading font-medium'}`}
              >
                <TrendingUp className="w-5 h-5" />
                My Performance
              </button>
              <button 
                onClick={() => setActiveTab('history')}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${activeTab === 'history' ? 'bg-primary-500/20 text-primary-400 font-semibold' : 'th-muted hover:bg-white/5 hover:th-heading font-medium'}`}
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
                  <h1 className="text-3xl font-display font-bold th-heading mb-6">Overview</h1>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                    <div className="glass rounded-2xl p-6 card-hover">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                          <Target className="w-5 h-5 text-primary-400" />
                        </div>
                        <span className="th-muted font-medium">Total Exams</span>
                      </div>
                      <div className="text-4xl font-display font-bold th-heading">{totalExams}</div>
                    </div>
                    
                    <div className="glass rounded-2xl p-6 card-hover">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
                          <CheckCircle className="w-5 h-5 text-emerald-400" />
                        </div>
                        <span className="th-muted font-medium">Overall Accuracy</span>
                      </div>
                      <div className="text-4xl font-display font-bold text-emerald-400">{overallAccuracy}%</div>
                    </div>
                    
                    <div className="glass rounded-2xl p-6 card-hover">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
                          <Award className="w-5 h-5 text-amber-400" />
                        </div>
                        <span className="th-muted font-medium">Best Score</span>
                      </div>
                      <div className="text-4xl font-display font-bold text-amber-400">
                        {bestExam.percentage > 0 ? `${bestExam.percentage}%` : '-'}
                      </div>
                    </div>
                  </div>

                  {examHistory.length === 0 ? (
                    <div className="glass rounded-3xl p-10 text-center flex flex-col items-center">
                      <div className="w-16 h-16 bg-surface-700/30 rounded-full flex items-center justify-center mb-4">
                        <BookOpen className="w-8 h-8 th-muted" />
                      </div>
                      <h3 className="text-xl font-display font-semibold th-heading mb-2">No Exams Taken Yet</h3>
                      <p className="th-muted mb-6">Start your first assessment to track your progress here.</p>
                      <button 
                        onClick={() => navigate('/select-exam')}
                        className="btn-primary text-white px-6 py-3 rounded-xl font-medium"
                      >
                        Take an Exam
                      </button>
                    </div>
                  ) : (
                    <div className="glass rounded-3xl p-6 border border-primary-500/10">
                      <h3 className="font-display font-semibold th-heading mb-4 text-lg">Recent Activity</h3>
                      <div className="space-y-4">
                        {examHistory.slice(0, 3).map((exam, i) => (
                          <div key={i} className="bg-surface-800/30 p-4 rounded-xl flex items-center justify-between border border-white/5">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 rounded-lg bg-surface-700/50 flex items-center justify-center shrink-0">
                                <Clock className="w-5 h-5 th-faint" />
                              </div>
                              <div>
                                <h4 className="font-semibold th-heading">{exam.topics ? exam.topics.join(', ') : 'Aptitude Test'}</h4>
                                <div className="text-xs th-muted flex items-center gap-2 mt-1">
                                  <Calendar className="w-3 h-3" />
                                  {formatDate(exam.date)}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="font-display font-bold text-lg text-emerald-400">{exam.percentage}%</div>
                              <div className="text-xs th-faint">Score</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* === PERFORMANCE TAB === */}
              {activeTab === 'performance' && (
                <div>
                  <h1 className="text-3xl font-display font-bold th-heading mb-6">My Performance</h1>
                  
                  {performanceData.length === 0 ? (
                    <div className="glass rounded-3xl p-10 text-center">
                      <p className="th-muted">Not enough data to display performance insights. Take some exams first!</p>
                    </div>
                  ) : (
                    <div className="glass rounded-3xl p-8">
                      <h3 className="font-display font-semibold th-heading mb-6 text-lg">Accuracy by Topic</h3>
                      <div className="space-y-6">
                        {performanceData.map((data, i) => (
                          <div key={i}>
                            <div className="flex justify-between text-sm mb-2">
                              <span className="font-medium th-heading">{data.topic}</span>
                              <span className="th-muted">{data.accuracy}%</span>
                            </div>
                            <div className="w-full h-3 bg-surface-700/50 rounded-full overflow-hidden">
                              <div 
                                className={`h-full rounded-full transition-all duration-1000 ${
                                  data.accuracy >= 75 ? 'bg-emerald-500' : 
                                  data.accuracy >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${data.accuracy}%` }}
                              ></div>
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
                  
                  <div className="glass rounded-3xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-surface-800/50 border-b th-divider">
                            <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Date</th>
                            <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Topics</th>
                            <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Questions</th>
                            <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider">Penalty</th>
                            <th className="p-4 text-xs font-semibold th-muted uppercase tracking-wider text-right">Score</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y th-divider">
                          {examHistory.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="p-8 text-center th-muted">No exams taken yet.</td>
                            </tr>
                          ) : (
                            examHistory.map((exam, i) => (
                              <tr key={i} className="hover:bg-white/5 transition-colors">
                                <td className="p-4 th-body text-sm whitespace-nowrap">{formatDate(exam.date)}</td>
                                <td className="p-4 th-heading font-medium text-sm max-w-xs truncate">
                                  {exam.topics ? exam.topics.join(', ') : 'Mixed'}
                                </td>
                                <td className="p-4 th-muted text-sm">{exam.total} Qs</td>
                                <td className="p-4 text-sm">
                                  {exam.negativeMarking ? (
                                    <span className="text-amber-400 bg-amber-500/10 px-2 py-1 rounded-md text-xs font-medium border border-amber-500/20">-0.25</span>
                                  ) : (
                                    <span className="th-faint px-2 py-1 text-xs">None</span>
                                  )}
                                </td>
                                <td className="p-4 text-right">
                                  <span className={`font-display font-bold ${
                                    exam.percentage >= 75 ? 'text-emerald-400' :
                                    exam.percentage >= 50 ? 'text-amber-400' : 'text-rose-400'
                                  }`}>
                                    {exam.percentage}%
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
    </div>
  );
};

export default Dashboard;
