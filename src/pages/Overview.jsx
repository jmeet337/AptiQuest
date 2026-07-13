import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { 
  GraduationCap, ArrowLeft, TrendingUp, BarChart3, 
  Target, Award, Calendar, ChevronRight, XCircle, Ban
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const Overview = () => {
  const navigate = useNavigate();
  const { examHistory, user } = useStore();

  // Calculate aggregated stats
  const stats = useMemo(() => {
    if (!examHistory || examHistory.length === 0) return null;

    const totalExams = examHistory.length;
    const completedExams = examHistory.filter(e => !e.violated).length;
    const violations = examHistory.filter(e => e.violated).length;

    let totalScore = 0;
    let totalMaxScore = 0;
    let totalQuestions = 0;
    let totalAttempted = 0;
    let totalCorrect = 0;

    // Topic aggregation
    const topicData = {};

    examHistory.forEach(exam => {
      if (exam.violated) return; // Don't count zeroed scores from violations towards averages

      totalScore += (exam.score || 0);
      totalMaxScore += (exam.total || 0);
      totalQuestions += (exam.total || 0);
      totalAttempted += (exam.attempted || 0);
      totalCorrect += (exam.correct || 0);

      // Aggregate topics
      if (exam.topicStats) {
        Object.entries(exam.topicStats).forEach(([topic, data]) => {
          if (!topicData[topic]) {
            topicData[topic] = { total: 0, correct: 0 };
          }
          topicData[topic].total += (data.total || 0);
          topicData[topic].correct += (data.correct || 0);
        });
      }
    });

    const averageScore = completedExams && totalMaxScore > 0 ? (totalScore / totalMaxScore) * 100 : 0;
    const overallAccuracy = totalAttempted > 0 ? (totalCorrect / totalAttempted) * 100 : 0;

    // Format topic data for display
    const formattedTopics = Object.entries(topicData)
      .map(([name, data]) => ({
        name,
        accuracy: data.total > 0 ? (data.correct / data.total) * 100 : 0,
        total: data.total
      }))
      .sort((a, b) => b.accuracy - a.accuracy); // Sort by highest accuracy

    return {
      totalExams,
      completedExams,
      violations,
      averageScore,
      overallAccuracy,
      formattedTopics
    };
  }, [examHistory]);

  const formatDate = (dateString) => {
    const d = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' 
    }).format(d);
  };

  const getScoreColor = (percent) => {
    if (percent >= 80) return 'text-emerald-400';
    if (percent >= 50) return 'text-amber-400';
    return 'text-rose-400';
  };

  const getTopicColor = (topicName) => {
    switch (topicName) {
      case 'Quantitative': return 'bg-primary-500';
      case 'Logical': return 'bg-amber-500';
      case 'Verbal': return 'bg-emerald-500';
      case 'Technical': return 'bg-rose-500';
      default: return 'bg-primary-500';
    }
  };

  return (
    <div className="min-h-screen gradient-bg relative overflow-hidden">
      {/* Background Orbs */}
      <div className="orb w-96 h-96 bg-primary-600 top-[-5%] left-[-5%] animate-pulse-slow"></div>
      <div className="orb w-80 h-80 bg-purple-600 bottom-[20%] right-[-10%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>

      {/* Navigation */}
      <nav className="relative z-10 glass border-b th-divider px-6 py-4 sticky top-0">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate('/dashboard')}
              className="p-2 th-muted hover:th-heading hover:bg-white/10 rounded-xl transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="h-6 w-px bg-white/10"></div>
            <Logo size="sm" />
          </div>
          <ThemeToggle />
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-6 py-10">
        <div className="mb-10 animate-slide-up">
          <h1 className="text-3xl md:text-4xl font-display font-bold th-heading mb-2">
            Your <span className="gradient-text">Progress</span>
          </h1>
          <p className="th-muted">Track your performance and identify areas for improvement.</p>
        </div>

        {!stats ? (
          <div className="glass rounded-3xl p-16 text-center animate-fade-in">
            <div className="w-20 h-20 bg-surface-800/50 rounded-full flex items-center justify-center mx-auto mb-6">
              <BarChart3 className="w-10 h-10 th-muted" />
            </div>
            <h3 className="text-xl font-display font-bold th-heading mb-2">No Data Yet</h3>
            <p className="th-muted max-w-md mx-auto mb-8">
              You haven't completed any exams yet. Head over to the dashboard to launch your first exam and start tracking your progress.
            </p>
            <button 
              onClick={() => navigate('/dashboard')}
              className="btn-primary text-white px-6 py-3 rounded-xl font-medium inline-flex items-center gap-2"
            >
              Launch Exam
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column - Stats Overview */}
            <div className="lg:col-span-1 space-y-6">
              
              {/* High-Level Stats */}
              <div className="glass rounded-3xl p-6 animate-slide-up">
                <h3 className="font-display font-semibold th-heading mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary-400" />
                  Performance Overview
                </h3>
                
                <div className="space-y-6">
                  <div>
                    <div className="th-muted text-sm mb-1">Average Score</div>
                    <div className="flex items-end gap-2">
                      <span className={`text-4xl font-display font-bold ${getScoreColor(stats.averageScore)}`}>
                        {stats.averageScore.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="h-px w-full th-divider border-t"></div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <div className="th-muted text-xs mb-1">Total Exams</div>
                      <div className="text-xl font-display font-bold th-heading">{stats.totalExams}</div>
                    </div>
                    <div>
                      <div className="th-muted text-xs mb-1">Overall Accuracy</div>
                      <div className="text-xl font-display font-bold text-primary-400">
                        {stats.overallAccuracy.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {stats.violations > 0 && (
                    <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 flex items-center gap-3">
                      <Ban className="w-8 h-8 text-rose-400 shrink-0" />
                      <div>
                        <div className="text-rose-400 font-semibold text-sm">Security Violations</div>
                        <div className="th-faint text-xs">{stats.violations} exams terminated</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Topic Strengths */}
              <div className="glass rounded-3xl p-6 animate-slide-up-delayed">
                <h3 className="font-display font-semibold th-heading mb-6 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  Topic Mastery
                </h3>
                
                {stats.formattedTopics.length > 0 ? (
                  <div className="space-y-5">
                    {stats.formattedTopics.map((topic, idx) => (
                      <div key={idx}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="th-body text-sm font-medium">{topic.name}</span>
                          <span className="th-heading font-semibold text-sm">{Math.round(topic.accuracy)}%</span>
                        </div>
                        <div className="w-full h-2 bg-surface-800/50 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${getTopicColor(topic.name)} transition-all duration-1000 ease-out`}
                            style={{ width: `${topic.accuracy}%` }}
                          ></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 th-muted text-sm">
                    Not enough data to calculate topic mastery.
                  </div>
                )}
              </div>
            </div>

            {/* Right Column - Exam History */}
            <div className="lg:col-span-2 animate-slide-up-delayed-2">
              <div className="glass rounded-3xl p-6 md:p-8 h-full">
                <h3 className="font-display font-semibold th-heading mb-6 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-amber-400" />
                  Exam History
                </h3>

                <div className="space-y-4">
                  {examHistory.map((exam) => (
                    <div key={exam.id} className="glass-light rounded-2xl p-5 card-hover">
                      {exam.violated ? (
                        // VIOLATED EXAM CARD
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                Terminated
                              </span>
                              <span className="th-faint text-xs">{formatDate(exam.date)}</span>
                            </div>
                            <div className="text-rose-400 font-medium text-sm flex items-center gap-2">
                              <Ban className="w-4 h-4" />
                              {exam.violationReason || "Security Policy Violation"}
                            </div>
                          </div>
                          <div className="text-left sm:text-right">
                            <div className="th-faint text-xs mb-1">Score</div>
                            <div className="text-xl font-display font-bold text-rose-500/50 line-through">0.00</div>
                          </div>
                        </div>
                      ) : (
                        // NORMAL EXAM CARD
                        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <span className="bg-primary-500/20 text-primary-400 border border-primary-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                                {exam.difficulty || 'Unknown'}
                              </span>
                              <span className="th-faint text-xs">{formatDate(exam.date)}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {(exam.topics || []).map(t => (
                                <span key={t} className="th-muted text-xs bg-surface-800/50 px-2 py-1 rounded-md">
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-6 text-left sm:text-right">
                            <div>
                              <div className="th-faint text-xs mb-1">Accuracy</div>
                              <div className="th-heading font-semibold">{exam.accuracy || 0}%</div>
                            </div>
                            <div>
                              <div className="th-faint text-xs mb-1">Score</div>
                              <div className={`text-xl font-display font-bold ${getScoreColor(exam.percentage || 0)}`}>
                                {(exam.score || 0).toFixed(2)}
                                <span className="text-sm th-muted font-normal"> / {exam.total || 0}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
                
                <div className="mt-6 text-center th-faint text-xs">
                  Showing last {examHistory.length} exam{examHistory.length !== 1 ? 's' : ''}
                </div>
              </div>
            </div>

          </div>
        )}
      </main>
    </div>
  );
};

export default Overview;
