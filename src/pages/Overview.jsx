import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useStore from '../store/useStore';
import { subscribeToUserExams } from '../services/dbService';
import { 
  ArrowLeft, TrendingUp, BarChart3, 
  Target, Award, Calendar, ChevronRight, Ban, Activity
} from 'lucide-react';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';
import ErrorPopup from '../components/ErrorPopup';

// ============================================================
// SVG Score Trend Line Chart Component
// ============================================================
const ScoreTrendChart = ({ examHistory }) => {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Map all exams chronologically (oldest first)
  const dataPoints = useMemo(() => {
    if (!examHistory || examHistory.length === 0) return [];
    return [...examHistory]
      .reverse()
      .map((exam, idx) => ({
        index: idx,
        score: Math.max(0, exam.percentage ?? (exam.total ? Math.round(((exam.score || 0) / exam.total) * 100) : 0)),
        accuracy: Math.max(0, exam.accuracy ?? (exam.attempted ? Math.round(((exam.correct || 0) / exam.attempted) * 100) : 0)),
        date: new Date(exam.date || Date.now()),
        label: exam.date ? new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(exam.date)) : `#${idx + 1}`,
        total: exam.total || 0,
        correct: exam.correct || 0,
        violated: !!exam.violated,
        violationReason: exam.violationReason,
      }));
  }, [examHistory]);

  if (dataPoints.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 th-muted text-sm">
        <Activity className="w-8 h-8 mb-3 th-faint" />
        No exams recorded yet. Take an exam to see your score trend.
      </div>
    );
  }

  const width = 500;
  const height = 220;
  const padding = { top: 30, right: 30, bottom: 40, left: 45 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const maxScore = 100;
  const minScore = 0;

  // Scale functions
  const xScale = (i) => {
    if (dataPoints.length <= 1) {
      return padding.left + chartW / 2;
    }
    return padding.left + (i / (dataPoints.length - 1)) * chartW;
  };

  const yScale = (val) => padding.top + chartH - ((val - minScore) / (maxScore - minScore)) * chartH;

  // Build SVG path for the line
  const linePath = dataPoints.length > 1
    ? dataPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i).toFixed(1)} ${yScale(p.score).toFixed(1)}`).join(' ')
    : `M ${padding.left} ${yScale(dataPoints[0].score).toFixed(1)} L ${padding.left + chartW} ${yScale(dataPoints[0].score).toFixed(1)}`;

  // Build area path (fill under the line)
  const areaPath = dataPoints.length > 1
    ? `${linePath} L ${xScale(dataPoints.length - 1).toFixed(1)} ${(padding.top + chartH).toFixed(1)} L ${padding.left.toFixed(1)} ${(padding.top + chartH).toFixed(1)} Z`
    : `${linePath} L ${padding.left + chartW} ${(padding.top + chartH).toFixed(1)} L ${padding.left} ${(padding.top + chartH).toFixed(1)} Z`;

  // Horizontal grid lines
  const gridLines = [0, 25, 50, 75, 100];

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
        <defs>
          {/* Gradient for the area fill */}
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
          {/* Gradient for the line */}
          <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="50%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#a78bfa" />
          </linearGradient>
          {/* Glow filter for dots */}
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>

        {/* Grid lines */}
        {gridLines.map((val) => (
          <g key={val}>
            <line
              x1={padding.left}
              y1={yScale(val)}
              x2={padding.left + chartW}
              y2={yScale(val)}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="4 4"
            />
            <text
              x={padding.left - 8}
              y={yScale(val) + 4}
              textAnchor="end"
              className="fill-current"
              style={{ fontSize: '10px', opacity: 0.35 }}
            >
              {val}%
            </text>
          </g>
        ))}

        {/* Area fill under the line */}
        <path
          d={areaPath}
          fill="url(#areaGradient)"
          className="transition-all duration-700"
        />

        {/* Main line */}
        <path
          d={linePath}
          fill="none"
          stroke="url(#lineGradient)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-500"
        />

        {/* Data points */}
        {dataPoints.map((p, i) => (
          <g key={i}>
            {/* Hover target (invisible larger circle) */}
            <circle
              cx={xScale(i)}
              cy={yScale(p.score)}
              r={12}
              fill="transparent"
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoveredPoint(i)}
              onMouseLeave={() => setHoveredPoint(null)}
            />
            {/* Visible dot */}
            <circle
              cx={xScale(i)}
              cy={yScale(p.score)}
              r={hoveredPoint === i ? 5.5 : 4}
              fill={hoveredPoint === i ? '#a78bfa' : '#6366f1'}
              stroke="#1e1b4b"
              strokeWidth="2"
              filter={hoveredPoint === i ? 'url(#glow)' : undefined}
              className="transition-all duration-200"
            />
            {/* X-axis labels */}
            <text
              x={xScale(i)}
              y={padding.top + chartH + 20}
              textAnchor="middle"
              className="fill-current"
              style={{ fontSize: '9px', opacity: 0.4 }}
            >
              {p.label}
            </text>
          </g>
        ))}

        {/* Tooltip */}
        {hoveredPoint !== null && (() => {
          const p = dataPoints[hoveredPoint];
          const tx = xScale(hoveredPoint);
          const ty = yScale(p.score);
          // Flip tooltip if near right edge
          const flipX = tx > width - 100;
          const tooltipX = flipX ? tx - 95 : tx + 10;
          const tooltipY = Math.max(10, ty - 45);

          return (
            <g>
              {/* Vertical indicator line */}
              <line
                x1={tx}
                y1={ty + 6}
                x2={tx}
                y2={padding.top + chartH}
                stroke="#6366f1"
                strokeOpacity="0.3"
                strokeDasharray="3 3"
              />
              {/* Tooltip background */}
              <rect
                x={tooltipX}
                y={tooltipY}
                width={88}
                height={40}
                rx={8}
                fill="rgba(30, 27, 75, 0.92)"
                stroke="#6366f1"
                strokeWidth="1"
                strokeOpacity="0.4"
              />
              <text x={tooltipX + 10} y={tooltipY + 16} style={{ fontSize: '11px', fontWeight: 700 }} fill="#a78bfa">
                {p.score}%
              </text>
              <text x={tooltipX + 10} y={tooltipY + 30} style={{ fontSize: '9px' }} fill="#94a3b8">
                {p.correct}/{p.total} correct
              </text>
            </g>
          );
        })()}

        {/* Y-axis label */}
        <text
          x={12}
          y={padding.top + chartH / 2}
          textAnchor="middle"
          transform={`rotate(-90, 12, ${padding.top + chartH / 2})`}
          className="fill-current"
          style={{ fontSize: '10px', opacity: 0.3 }}
        >
          Score %
        </text>
      </svg>
    </div>
  );
};

// ============================================================
// SVG Topic Radar Chart Component
// ============================================================
const TopicRadarChart = ({ topics }) => {
  const [hoveredTopic, setHoveredTopic] = useState(null);

  if (!topics || topics.length < 3) {
    return (
      <div className="flex flex-col items-center justify-center py-10 th-muted text-sm">
        <Target className="w-8 h-8 mb-3 th-faint" />
        Need data from at least 3 topics to render radar chart.
      </div>
    );
  }

  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 100;
  const levels = 4; // concentric rings

  const angleStep = (2 * Math.PI) / topics.length;
  // Start from top (-90°)
  const startAngle = -Math.PI / 2;

  // Get point on the radar for a given index and value (0-100)
  const getPoint = (index, value) => {
    const angle = startAngle + index * angleStep;
    const r = (value / 100) * maxRadius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  // Topic colors for the dots
  const topicDotColors = ['#818cf8', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6', '#06b6d4', '#ec4899'];

  // Build the data polygon path
  const dataPath = topics
    .map((t, i) => {
      const pt = getPoint(i, t.accuracy);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="relative w-full flex justify-center">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-auto max-w-[280px]" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="radarFill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.08" />
          </linearGradient>
          <filter id="radarGlow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Concentric rings */}
        {Array.from({ length: levels }, (_, lvl) => {
          const r = ((lvl + 1) / levels) * maxRadius;
          const ringPoints = topics
            .map((_, i) => {
              const angle = startAngle + i * angleStep;
              return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={lvl}
              points={ringPoints}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
          );
        })}

        {/* Axis lines from center to each vertex */}
        {topics.map((_, i) => {
          const pt = getPoint(i, 100);
          return (
            <line
              key={i}
              x1={cx}
              y1={cy}
              x2={pt.x}
              y2={pt.y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
          );
        })}

        {/* Data polygon (filled area) */}
        <polygon
          points={dataPath}
          fill="url(#radarFill)"
          stroke="#6366f1"
          strokeWidth="2"
          strokeLinejoin="round"
          filter="url(#radarGlow)"
          className="transition-all duration-500"
        />

        {/* Data point dots & labels */}
        {topics.map((t, i) => {
          const pt = getPoint(i, t.accuracy);
          const labelPt = getPoint(i, 120);
          const isHovered = hoveredTopic === i;
          const color = topicDotColors[i % topicDotColors.length];
          
          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredTopic(i)}
              onMouseLeave={() => setHoveredTopic(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Invisible hover target */}
              <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
              {/* Visible dot */}
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 5.5 : 4}
                fill={color}
                stroke="#1e1b4b"
                strokeWidth="2"
                className="transition-all duration-200"
              />
              {/* Topic label */}
              <text
                x={labelPt.x}
                y={labelPt.y}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-current"
                style={{
                  fontSize: isHovered ? '11px' : '9.5px',
                  opacity: isHovered ? 0.9 : 0.5,
                  fontWeight: isHovered ? 700 : 500,
                  transition: 'all 0.2s',
                }}
              >
                {t.name.length > 10 ? t.name.slice(0, 9) + '…' : t.name}
              </text>
              {/* Accuracy label on hover */}
              {isHovered && (
                <text
                  x={pt.x}
                  y={pt.y - 12}
                  textAnchor="middle"
                  fill={color}
                  style={{ fontSize: '11px', fontWeight: 700 }}
                >
                  {Math.round(t.accuracy)}%
                </text>
              )}
            </g>
          );
        })}

        {/* Center label */}
        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          className="fill-current"
          style={{ fontSize: '9px', opacity: 0.25 }}
        >
          0%
        </text>
      </svg>
    </div>
  );
};

// ============================================================
// SVG Accuracy vs Score Bar Chart Component
// ============================================================
const AccuracyBarChart = ({ examHistory }) => {
  const [hoveredBar, setHoveredBar] = useState(null);

  const dataPoints = useMemo(() => {
    return examHistory
      .filter(e => !e.violated)
      .reverse()
      .slice(-8) // Show last 8 exams
      .map((exam, idx) => ({
        index: idx,
        score: exam.percentage || 0,
        accuracy: exam.accuracy || 0,
        label: `#${idx + 1}`,
        date: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(exam.date)),
      }));
  }, [examHistory]);

  if (dataPoints.length < 1) {
    return (
      <div className="flex flex-col items-center justify-center py-10 th-muted text-sm">
        <BarChart3 className="w-8 h-8 mb-3 th-faint" />
        No completed exams to display.
      </div>
    );
  }

  const width = 500;
  const height = 200;
  const padding = { top: 20, right: 20, bottom: 40, left: 40 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  const barGroupWidth = chartW / dataPoints.length;
  const barWidth = Math.min(barGroupWidth * 0.3, 20);
  const gap = 3;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="scoreBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#4f46e5" />
          </linearGradient>
          <linearGradient id="accuracyBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10b981" />
            <stop offset="100%" stopColor="#059669" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 25, 50, 75, 100].map((val) => {
          const y = padding.top + chartH - (val / 100) * chartH;
          return (
            <g key={val}>
              <line
                x1={padding.left}
                y1={y}
                x2={padding.left + chartW}
                y2={y}
                stroke="currentColor"
                strokeOpacity="0.06"
                strokeDasharray="3 3"
              />
              <text
                x={padding.left - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-current"
                style={{ fontSize: '9px', opacity: 0.3 }}
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {dataPoints.map((p, i) => {
          const groupX = padding.left + i * barGroupWidth + barGroupWidth / 2;
          const scoreH = (p.score / 100) * chartH;
          const accH = (p.accuracy / 100) * chartH;
          const isHovered = hoveredBar === i;

          return (
            <g
              key={i}
              onMouseEnter={() => setHoveredBar(i)}
              onMouseLeave={() => setHoveredBar(null)}
              style={{ cursor: 'pointer' }}
            >
              {/* Invisible hover target */}
              <rect
                x={groupX - barGroupWidth / 2}
                y={padding.top}
                width={barGroupWidth}
                height={chartH}
                fill="transparent"
              />
              {/* Score bar */}
              <rect
                x={groupX - barWidth - gap / 2}
                y={padding.top + chartH - scoreH}
                width={barWidth}
                height={scoreH}
                fill="url(#scoreBarGrad)"
                rx={3}
                opacity={isHovered ? 1 : 0.8}
                className="transition-all duration-200"
              />
              {/* Accuracy bar */}
              <rect
                x={groupX + gap / 2}
                y={padding.top + chartH - accH}
                width={barWidth}
                height={accH}
                fill="url(#accuracyBarGrad)"
                rx={3}
                opacity={isHovered ? 1 : 0.8}
                className="transition-all duration-200"
              />
              {/* X label */}
              <text
                x={groupX}
                y={padding.top + chartH + 16}
                textAnchor="middle"
                className="fill-current"
                style={{ fontSize: '9px', opacity: 0.4 }}
              >
                {p.date}
              </text>
              {/* Hover tooltip values */}
              {isHovered && (
                <>
                  <text
                    x={groupX - barWidth / 2 - gap / 2}
                    y={padding.top + chartH - scoreH - 6}
                    textAnchor="middle"
                    fill="#818cf8"
                    style={{ fontSize: '10px', fontWeight: 700 }}
                  >
                    {p.score}%
                  </text>
                  <text
                    x={groupX + barWidth / 2 + gap / 2}
                    y={padding.top + chartH - accH - 6}
                    textAnchor="middle"
                    fill="#10b981"
                    style={{ fontSize: '10px', fontWeight: 700 }}
                  >
                    {p.accuracy}%
                  </text>
                </>
              )}
            </g>
          );
        })}

        {/* Legend */}
        <rect x={width - 145} y={6} width={8} height={8} rx={2} fill="url(#scoreBarGrad)" />
        <text x={width - 133} y={14} className="fill-current" style={{ fontSize: '9px', opacity: 0.5 }}>Score %</text>
        <rect x={width - 75} y={6} width={8} height={8} rx={2} fill="url(#accuracyBarGrad)" />
        <text x={width - 63} y={14} className="fill-current" style={{ fontSize: '9px', opacity: 0.5 }}>Accuracy %</text>
      </svg>
    </div>
  );
};


// ============================================================
// Main Overview Page
// ============================================================
const Overview = () => {
  const navigate = useNavigate();
  const { user, examHistory, setExamHistory } = useStore();
  const [error, setError] = useState(null);

  // Real-time Firestore listener for live updates on the Overview page
  useEffect(() => {
    let unsubscribe = () => {};
    if (user?.uid) {
      unsubscribe = subscribeToUserExams(user.uid, (data, err) => {
        if (!err && Array.isArray(data)) {
          setExamHistory(data);
        } else if (err) {
          setError(err.message || 'Could not load your performance analytics.');
        }
      });
    } else {
      setExamHistory([]);
    }
    return () => unsubscribe();
  }, [user?.uid, setExamHistory]);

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
          <div className="space-y-8">
            
            {/* Row 1: Performance Overview + Score Trend Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Performance Overview */}
              <div className="lg:col-span-1 glass rounded-3xl p-6 animate-slide-up">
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

              {/* Score Trend Line Chart */}
              <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 animate-slide-up-delayed">
                <h3 className="font-display font-semibold th-heading mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary-400" />
                  Score Trend
                  <span className="th-faint text-xs font-normal ml-auto">Performance over time</span>
                </h3>
                <ScoreTrendChart examHistory={examHistory} />
              </div>
            </div>

            {/* Row 2: Topic Radar + Accuracy Bar Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Topic Radar Chart */}
              <div className="lg:col-span-1 glass rounded-3xl p-6 animate-slide-up-delayed">
                <h3 className="font-display font-semibold th-heading mb-4 flex items-center gap-2">
                  <Target className="w-5 h-5 text-emerald-400" />
                  Topic Radar
                  <span className="th-faint text-xs font-normal ml-auto">Hover to explore</span>
                </h3>
                <TopicRadarChart topics={stats.formattedTopics} />
              </div>

              {/* Accuracy vs Score Bar Chart */}
              <div className="lg:col-span-2 glass rounded-3xl p-6 md:p-8 animate-slide-up-delayed-2">
                <h3 className="font-display font-semibold th-heading mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-amber-400" />
                  Score vs Accuracy
                  <span className="th-faint text-xs font-normal ml-auto">Last {Math.min(8, examHistory.filter(e => !e.violated).length)} exams</span>
                </h3>
                <AccuracyBarChart examHistory={examHistory} />
              </div>
            </div>

            {/* Row 3: Topic Mastery Bars + Exam History */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Topic Strengths */}
              <div className="lg:col-span-1 glass rounded-3xl p-6 animate-slide-up-delayed-2">
                <h3 className="font-display font-semibold th-heading mb-6 flex items-center gap-2">
                  <Award className="w-5 h-5 text-amber-400" />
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

              {/* Exam History */}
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
          </div>
        )}
      </main>

      <ErrorPopup
        error={error}
        title="Failed to Load Analytics"
        onClose={() => setError(null)}
      />
    </div>
  );
};

export default Overview;
