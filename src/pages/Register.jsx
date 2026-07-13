import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUser } from '../services/authService';
import { GraduationCap, Mail, Lock, UserPlus, ShieldCheck, Zap, Target } from 'lucide-react';
import useStore from '../store/useStore';
import ThemeToggle from '../components/ThemeToggle';
import Logo from '../components/Logo';

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setLoading(true);
    setError(null);
    const result = await registerUser(email, password);
    if (result.error) {
      setError(result.error);
    } else {
      setSuccessMsg("Registration successful! We've sent a verification link to your email. Please verify your account before logging in.");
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
      <div className="orb w-96 h-96 bg-primary-600 top-[-10%] right-[-5%] animate-pulse-slow"></div>
      <div className="orb w-80 h-80 bg-purple-600 bottom-[-10%] left-[-5%] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      <div className="orb w-64 h-64 bg-emerald-600 top-[40%] right-[30%] animate-pulse-slow" style={{ animationDelay: '4s' }}></div>

      {/* Left Panel - Register Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-16 relative z-10">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile Logo */}
          <Logo size="lg" className="h-12 mb-8 lg:hidden" />

          <div className="glass rounded-3xl p-8 lg:p-10">
            <div className="mb-8">
              <h2 className="text-2xl font-display font-bold th-heading mb-2">Create your account</h2>
              <p className="th-muted">Start your competitive exam preparation today</p>
            </div>
            
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-4 rounded-xl mb-6 text-sm animate-slide-up">
                {error}
              </div>
            )}

            {successMsg ? (
              <div className="text-center animate-slide-up py-4">
                <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/30">
                  <Mail className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-display font-bold text-emerald-400 mb-3">Verify your email</h3>
                <p className="th-muted mb-8 text-sm leading-relaxed">{successMsg}</p>
                <Link to="/login" className="btn-primary text-white w-full py-3.5 rounded-xl inline-block font-semibold">
                  Go to Login
                </Link>
              </div>
            ) : (
              <>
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
                        placeholder="Minimum 6 characters"
                        className="w-full pl-12 pr-4 py-3.5 input-dark rounded-xl th-heading placeholder-surface-500 outline-none"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium th-body mb-2">Confirm Password</label>
                    <div className="relative">
                      <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 th-faint" />
                      <input
                        type="password"
                        required
                        placeholder="Re-enter your password"
                        className="w-full pl-12 pr-4 py-3.5 input-dark rounded-xl th-heading placeholder-surface-500 outline-none"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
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
                        <UserPlus className="w-5 h-5" />
                        Create Account
                      </>
                    )}
                  </button>
                </form>
                
                <div className="mt-8 pt-6 border-t th-divider text-center">
                  <p className="th-muted text-sm">
                    Already have an account?{' '}
                    <Link to="/login" className="text-primary-400 hover:text-primary-300 font-semibold transition-colors">
                      Sign in
                    </Link>
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Right Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center items-center p-16 relative z-10">
        <div className="max-w-lg animate-slide-up">
          <Logo size="xl" className="h-14 mb-8" />
          
          <h1 className="text-5xl font-display font-bold th-heading mb-6 leading-tight">
            Your Path to <br />
            <span className="gradient-text">Exam Excellence</span>
          </h1>
          <p className="th-muted text-lg mb-12 leading-relaxed">
            Join thousands of students who trust AptiQuest to prepare for their competitive examinations 
            with confidence and precision.
          </p>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mb-10">
            <div className="glass-light rounded-2xl p-5 text-center card-hover">
              <div className="text-3xl font-display font-bold gradient-text mb-1">3</div>
              <div className="th-muted text-xs font-medium">Difficulty Levels</div>
            </div>
            <div className="glass-light rounded-2xl p-5 text-center card-hover">
              <div className="text-3xl font-display font-bold gradient-text mb-1">100+</div>
              <div className="th-muted text-xs font-medium">Questions</div>
            </div>
            <div className="glass-light rounded-2xl p-5 text-center card-hover">
              <div className="text-3xl font-display font-bold gradient-text mb-1">∞</div>
              <div className="th-muted text-xs font-medium">Practice</div>
            </div>
          </div>

          {/* Feature List */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 th-body animate-slide-up-delayed">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Real-time timed exam simulation</span>
            </div>
            <div className="flex items-center gap-3 th-body animate-slide-up-delayed-2">
              <Target className="w-5 h-5 text-emerald-400" />
              <span>Configurable negative marking</span>
            </div>
            <div className="flex items-center gap-3 th-body" style={{ animation: 'slide-up 0.6s ease-out 0.45s both' }}>
              <ShieldCheck className="w-5 h-5 text-primary-400" />
              <span>Anti-cheat exam security</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
