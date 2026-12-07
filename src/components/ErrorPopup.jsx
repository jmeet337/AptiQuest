import { useEffect } from 'react';
import { AlertCircle, X } from 'lucide-react';

const ErrorPopup = ({ error, title = 'Error', onClose }) => {
  useEffect(() => {
    if (!error) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [error, onClose]);

  if (!error) return null;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="error-popup-title"
      aria-describedby="error-popup-message"
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative glass rounded-3xl p-6 sm:p-8 max-w-md w-full animate-slide-up border border-rose-500/30 shadow-2xl shadow-rose-900/20">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close error message"
          className="absolute top-4 right-4 p-2 rounded-xl th-muted hover:th-heading hover:bg-rose-500/10 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-4 mb-4 pr-8">
          <div className="w-12 h-12 bg-rose-500/20 rounded-xl flex items-center justify-center border border-rose-500/30 shrink-0">
            <AlertCircle className="w-6 h-6 text-rose-500" />
          </div>
          <div>
            <h3 id="error-popup-title" className="text-xl font-display font-bold text-rose-500">
              {title}
            </h3>
            <p className="th-muted text-xs">Please check and try again</p>
          </div>
        </div>

        <p
          id="error-popup-message"
          className="th-body text-sm leading-relaxed mb-6 glass-light p-4 rounded-2xl border border-rose-500/15"
        >
          {error}
        </p>

        <button
          type="button"
          onClick={onClose}
          className="w-full px-6 py-3 rounded-xl font-semibold bg-rose-500 hover:bg-rose-600 text-white transition-all duration-300 shadow-lg shadow-rose-500/25 cursor-pointer"
        >
          OK
        </button>
      </div>
    </div>
  );
};

export default ErrorPopup;
