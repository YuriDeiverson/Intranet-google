import React from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useIntranet } from '../../context/IntranetContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useIntranet();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="jrca-toasts fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto animate-toast-in flex items-start gap-3 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg border border-slate-700/70"
        >
          {toast.tone === 'success' && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />}
          {toast.tone === 'info' && <Info className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />}
          {toast.tone === 'warning' && <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium leading-tight">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{toast.description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dispensar aviso"
            className="text-slate-400 hover:text-white transition-colors shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
