import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginUser } from '../services/authService';
import { Mail, Lock, ArrowRight, Sparkles, Trophy, Users } from 'lucide-react';
import useStore from '../store/useStore';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const setUser = useStore(state => state.setUser);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await loginUser(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      setUser(result.user);
      navigate('/dashboard');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen gradient-bg flex relative overflow-hidden">
      {/* Theme Toggle */}
      <div className="absolute top-6 right-6 z-20">
        <ThemeToggle />
      </div>

      {/* Animated Background Orbs */}
      <div className="orb w-96 h-96 bg-primary-600 top-[-10%] left-[-5%] animate-pulse-slow"></div>
      <div className="orb w-80 h-80 bg-purple-600 bottom-[-10%] right-[-5%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      <div className="orb w-64 h-64 bg-primary-500 top-[50%] left-[30%] animate-pulse-slow" style={{ animationDelay: '4s' }}></div>

      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-16 relative z-10">
        <div className="max-w-lg animate-slide-up">
          <Logo size="xl" className="h-14 mb-8" />
          
          <h1 className="text-5xl font-display font-bold th-heading mb-6 leading-tight">
            Master Your <br />
            <span className="gradient-text">Interview Preparation</span>
          </h1>
          <p className="th-muted text-lg mb-12 leading-relaxed">
            The most advanced exam simulation platform. Practice with real-time anti-cheat protection, 
            adaptive difficulty, and detailed performance analytics.
          </p>

          {/* Feature Cards */}
          <div className="space-y-4">
            <div className="glass-light rounded-xl p-4 flex items-center gap-4 card-hover animate-slide-up-delayed">
              <div className="w-10 h-10 rounded-lg bg-primary-500/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-primary-400" />
              </div>
              <div>
                <div className="font-semibold th-heading text-sm">Adaptive Questions</div>
                <div className="th-muted text-xs">Powered by OpenTDB with 3 difficulty levels</div>
              </div>
            </div>
            <div className="glass-light rounded-xl p-4 flex items-center gap-4 card-hover animate-slide-up-delayed-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <div className="font-semibold th-heading text-sm">Detailed Analytics</div>
                <div className="th-muted text-xs">Score, accuracy, and performance breakdown</div>
              </div>
            </div>
            <div className="glass-light rounded-xl p-4 flex items-center gap-4 card-hover" style={{ animation: 'slide-up 0.6s ease-out 0.45s both' }}>
              <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <div className="font-semibold th-heading text-sm">Exam Security</div>
                <div className="th-muted text-xs">Full-screen mode and anti-cheat measures</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-16 relative z-10">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile Logo */}
          <Logo size="lg" className="h-12 mb-8 lg:hidden" />

          <div className="glass rounded-3xl p-8 lg:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-display font-bold th-heading mb-2">Welcome back</h2>
              <p className="th-muted">Sign in to continue your learning journey</p>
            </div>
            
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-xl mb-6 text-sm animate-slide-up">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium th-body mb-2">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 th-faint" />
                  <input
                    type="email"
                    required
                    placeholder="you@example.com"
                    className="w-full pl-12 pr-4 py-3.5 input-dark rounded-xl th-heading placeholder-surface-500 outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium th-body mb-2">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 th-faint" />
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    className="w-full pl-12 pr-4 py-3.5 input-dark rounded-xl th-heading placeholder-surface-500 outline-none"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <>
                    Sign In
                    <ArrowRight className="w-5 h-5" />
                  </>
                )}
              </button>
            </form>
            
            <div className="mt-8 pt-6 border-t th-divider text-center">
              <p className="th-muted text-sm">
                Don't have an account?{' '}
                <Link to="/register" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
                  Create one free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
