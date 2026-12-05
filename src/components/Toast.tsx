import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  tone?: 'success' | 'info';
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 print:hidden"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-apple-enter flex items-center gap-2.5 rounded-full bg-[#1D1D1F]/90 px-5 py-2.5 text-xs font-medium text-white shadow-xl ring-1 ring-white/15 backdrop-blur-xl"
        >
          {toast.tone === 'info' ? (
            <Info className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
          ) : (
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
          )}
          <span className="whitespace-nowrap">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="ml-1 rounded-full p-0.5 text-white/60 transition hover:text-white active:scale-[0.95]"
            aria-label="Dismiss notification"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
