import { Sun, Moon } from 'lucide-react';
import useStore from '../store/useStore';

const ThemeToggle = ({ className = '' }) => {
  const { theme, toggleTheme } = useStore();
  const isDark = theme === 'dark';

  return (
    <button
      onClick={toggleTheme}
      className={`relative w-14 h-7 rounded-full transition-all duration-500 flex items-center ${
        isDark 
          ? 'bg-surface-800 border border-primary-500/30 shadow-lg shadow-primary-500/10' 
          : 'bg-amber-100 border border-amber-300 shadow-lg shadow-amber-200/30'
      } ${className}`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {/* Sliding Knob */}
      <div
        className={`absolute w-5 h-5 rounded-full flex items-center justify-center transition-all duration-500 ease-in-out ${
          isDark 
            ? 'left-1 bg-primary-500 shadow-lg shadow-primary-500/50' 
            : 'left-[calc(100%-1.5rem)] bg-amber-500 shadow-lg shadow-amber-400/50'
        }`}
      >
        {isDark ? (
          <Moon className="w-3 h-3 text-white" />
        ) : (
          <Sun className="w-3 h-3 text-white" />
        )}
      </div>

      {/* Background Icons */}
      <div className="flex justify-between items-center w-full px-1.5">
        <Sun className={`w-3 h-3 transition-opacity duration-300 ${isDark ? 'opacity-30 text-surface-500' : 'opacity-0'}`} />
        <Moon className={`w-3 h-3 transition-opacity duration-300 ${isDark ? 'opacity-0' : 'opacity-30 text-amber-700'}`} />
      </div>
    </button>
  );
};

export default ThemeToggle;
