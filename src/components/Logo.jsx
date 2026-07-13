import { Brain, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';

const Logo = ({ className = "", showText = true, size = "md" }) => {
  const containerSizes = {
    sm: "w-8 h-8 rounded-lg",
    md: "w-10 h-10 rounded-xl",
    lg: "w-12 h-12 rounded-xl",
    xl: "w-14 h-14 rounded-2xl"
  };

  const iconSizes = {
    sm: "w-4 h-4",
    md: "w-5 h-5",
    lg: "w-6 h-6",
    xl: "w-8 h-8"
  };

  const textSizes = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl"
  };

  return (
    <Link to="/" className={`flex items-center gap-3 hover:opacity-90 transition-opacity ${className}`}>
      <div className={`${containerSizes[size]} relative flex items-center justify-center shrink-0 group`}>
        {/* Animated outer glow */}
        <div className="absolute inset-0 rounded-[inherit] bg-gradient-to-tr from-primary-600 to-emerald-400 opacity-30 group-hover:opacity-60 transition-opacity duration-500 animate-pulse-slow"></div>
        
        {/* Inner glass box - Uses theme aware glass-light */}
        <div className="absolute inset-0 rounded-[inherit] glass-light shadow-[inset_0_0_15px_rgba(255,255,255,0.1)]"></div>
        
        {/* Icons - Uses th-heading for theme aware color */}
        <Brain className={`relative z-10 th-heading drop-shadow-md transition-transform duration-500 group-hover:scale-110 ${iconSizes[size]}`} />
        <Sparkles className="absolute -top-1 -right-1 w-3 h-3 text-amber-400 animate-pulse z-20 drop-shadow-lg" />
      </div>

      {showText && (
        <span className={`font-display font-bold gradient-text drop-shadow-sm ${textSizes[size]}`}>
          AptiQuest
        </span>
      )}
    </Link>
  );
};

export default Logo;
