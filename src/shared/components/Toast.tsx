import React from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="position-fixed d-flex flex-column gap-2"
      style={{ bottom: 20, right: 20, zIndex: 1080, maxWidth: 380 }}
      aria-live="polite"
    >
      {toasts.map((t) => {
        const icon =
          t.type === 'success' ? (
            <CheckCircle2 size={18} className="text-emerald-700 shrink-0" />
          ) : t.type === 'error' ? (
            <AlertTriangle size={18} className="text-red-600 shrink-0" />
          ) : (
            <Info size={18} className="text-slate-600 shrink-0" />
          );

        return (
          <div
            key={t.id}
            role="status"
            className="bg-white border border-slate-200 shadow-lg rounded-xl p-3 d-flex align-items-start gap-2.5"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-grow-1 min-w-0">
              <div className="text-sm fw-semibold text-slate-900">{t.title}</div>
              {t.message && <div className="text-xs text-slate-600 mt-0.5">{t.message}</div>}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Tutup notifikasi"
              className="btn btn-sm btn-link text-slate-400 hover:text-slate-700 p-0 border-0"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
