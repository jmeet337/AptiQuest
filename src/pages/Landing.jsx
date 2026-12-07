import { useNavigate } from 'react-router-dom';
import { 
  ArrowRight, ShieldCheck, TrendingUp, Brain, Target, Shield, BookOpen, ChevronRight
} from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';
import useStore from '../store/useStore';

const Landing = () => {
  const navigate = useNavigate();
  const user = useStore(state => state.user);

  return (
    <div className="min-h-screen gradient-bg relative overflow-hidden flex flex-col">
      {/* Background Orbs */}
      <div className="orb w-96 h-96 bg-primary-600 top-[-10%] right-[-5%] animate-pulse-slow"></div>
      <div className="orb w-[500px] h-[500px] bg-purple-600 bottom-[-20%] left-[-10%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      <div className="orb w-64 h-64 bg-emerald-600 top-[40%] right-[30%] animate-pulse-slow" style={{ animationDelay: '4s' }}></div>

      {/* Navigation */}
      <nav className="relative z-20 glass border-b th-divider px-6 py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <Logo size="md" />
          <div className="flex items-center gap-6">
            <ThemeToggle />
            {user ? (
              <button 
                onClick={() => navigate('/dashboard')}
                className="btn-primary text-white px-5 py-2 rounded-xl font-medium hidden sm:flex items-center gap-2"
              >
                Go to Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="hidden sm:flex items-center gap-4">
                <button 
                  onClick={() => navigate('/login')}
                  className="th-heading font-medium hover:text-primary-500 transition-colors"
                >
                  Log In
                </button>
                <button 
                  onClick={() => navigate('/register')}
                  className="btn-primary text-white px-5 py-2 rounded-xl font-medium"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-grow flex flex-col items-center justify-center px-6 py-20 text-center">
        <div className="max-w-4xl mx-auto animate-slide-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-light border border-primary-500/30 text-primary-500 font-medium text-sm mb-8">
            <SparklesIcon className="w-4 h-4" />
            <span>The next generation of aptitude testing</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-display font-bold th-heading leading-tight mb-6">
            Master Your <br />
            <span className="gradient-text">Interview Preparation</span>
          </h1>
          
          <p className="th-muted text-lg md:text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
            Practice with real-time zero-tolerance anti-cheat protection, 
            adaptive difficulty, and detailed topic-wise performance analytics.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={() => navigate(user ? '/dashboard' : '/register')}
              className="w-full sm:w-auto btn-primary text-white px-8 py-4 rounded-2xl font-semibold text-lg flex items-center justify-center gap-2 group shadow-xl shadow-primary-500/25"
            >
              Start Practicing
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            {!user && (
              <button 
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto glass th-heading px-8 py-4 rounded-2xl font-semibold text-lg hover:text-primary-500 hover:border-primary-500/40 card-hover transition-all"
              >
                Log Into Account
              </button>
            )}
          </div>
        </div>

        {/* Feature Grid */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mt-24 animate-slide-up-delayed">
          <FeatureCard 
            icon={<Shield className="w-6 h-6 text-rose-400" />}
            title="Zero-Tolerance Security"
            desc="Military-grade proctoring. Auto-submits on tab switches, window minimization, or exiting full-screen."
            color="rose"
          />
          <FeatureCard 
            icon={<Brain className="w-6 h-6 text-primary-400" />}
            title="Topic Mastery"
            desc="Test your skills across Quantitative, Logical, Verbal, and Technical aptitude categories."
            color="primary"
          />
          <FeatureCard 
            icon={<TrendingUp className="w-6 h-6 text-emerald-400" />}
            title="Detailed Analytics"
            desc="Track your progress over time with comprehensive insights and accuracy metrics."
            color="emerald"
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t th-divider mt-auto py-8 text-center th-faint text-sm">
        <p>© {new Date().getFullYear()} AptiQuest. All rights reserved.</p>
      </footer>
    </div>
  );
};

const FeatureCard = ({ icon, title, desc, color }) => {
  const colorClasses = {
    rose: 'bg-rose-500/10 border-rose-500/20',
    primary: 'bg-primary-500/10 border-primary-500/20',
    emerald: 'bg-emerald-500/10 border-emerald-500/20',
  };

  return (
    <div className="glass-light p-8 rounded-3xl text-left card-hover hover:border-white/20 transition-all duration-300">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-6 border ${colorClasses[color]}`}>
        {icon}
      </div>
      <h3 className="text-xl font-display font-bold th-heading mb-3">{title}</h3>
      <p className="th-muted leading-relaxed">{desc}</p>
    </div>
  );
};

// Mini Sparkle Icon for the badge
const SparklesIcon = (props) => (
  <svg 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    {...props}
  >
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

export default Landing;
