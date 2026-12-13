import { useCallback, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastContext } from './toastContext.js';

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(1);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success') => {
      const id = idRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setTimeout(() => {
        dismiss(id);
      }, 3600);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-full sm:max-w-sm"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const styles =
            t.type === 'error'
              ? 'border-red-200 bg-white text-red-900'
              : t.type === 'info'
                ? 'border-[#E7E5E0] bg-white text-[#1C1917]'
                : 'border-emerald-200 bg-white text-[#1C1917]';

          const Icon =
            t.type === 'error'
              ? AlertCircle
              : t.type === 'info'
                ? Info
                : CheckCircle2;

          const iconColor =
            t.type === 'error'
              ? 'text-red-700'
              : t.type === 'info'
                ? 'text-stone-600'
                : 'text-emerald-800';

          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg shadow-stone-900/5 ${styles}`}
            >
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
              <p className="text-sm font-medium leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                className="ml-auto rounded-md p-0.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
