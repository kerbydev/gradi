import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useAppState } from '@/state/AppStateContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useAppState();
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 flex flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-2xl bg-[#141418]/95 backdrop-blur-xl border border-[#26262C] p-3.5 shadow-xl shadow-black/50"
          >
            {isSuccess ? (
              <CheckCircle2 className="h-5 w-5 text-[#5CD8B4] shrink-0 mt-0.5" />
            ) : isError ? (
              <AlertCircle className="h-5 w-5 text-[#F87171] shrink-0 mt-0.5" />
            ) : (
              <Info className="h-5 w-5 text-[#60A5FA] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#A1A1AA] mt-0.5">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[#71717A] hover:text-white hover:bg-[#1E1E24] transition-colors duration-150"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
