import React from 'react';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';
import type { ToastMessage } from '../types/car';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const variantStyles: Record<ToastMessage['variant'], { border: string; iconColor: string; label: string }> = {
  success: {
    border: 'border-emerald-500/40',
    iconColor: 'text-emerald-400',
    label: 'Success',
  },
  error: {
    border: 'border-[#D92027]/60',
    iconColor: 'text-[#EF4444]',
    label: 'Error',
  },
  warning: {
    border: 'border-[#C9A45C]/60',
    iconColor: 'text-[#C9A45C]',
    label: 'Notice',
  },
  info: {
    border: 'border-white/20',
    iconColor: 'text-[#E2C37E]',
    label: 'Info',
  },
};

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 left-4 sm:left-auto z-[70] flex flex-col gap-2.5 sm:w-full sm:max-w-sm pointer-events-none safe-bottom"
    >
      {toasts.map((toast) => {
        const style = variantStyles[toast.variant];
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? AlertCircle
              : toast.variant === 'warning'
                ? TriangleAlert
                : Info;

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-xl bg-[#182847]/95 backdrop-blur-md border ${style.border} px-4 py-3.5 shadow-2xl shadow-[#050B18]/65 text-sm text-[#F8F6F0]`}
          >
            <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${style.iconColor}`} aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <span className="sr-only">{style.label}: </span>
              <p className="leading-snug break-words">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 -mr-1.5 -mt-1.5 min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[#A8A298] hover:text-[#F5F2EB] hover:bg-white/10 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
