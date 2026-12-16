import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { dismissToast } from '../../store/toastSlice';

const TONES = {
  success: { icon: CheckCircle2, className: 'text-success' },
  error: { icon: AlertTriangle, className: 'text-danger' },
  info: { icon: Info, className: 'text-muted' },
} as const;

export function Toaster() {
  const toasts = useAppSelector((state) => state.toasts.items);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      window.setTimeout(
        () => dispatch(dismissToast(toast.id)),
        toast.tone === 'error' ? 8000 : 4500,
      ),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [toasts, dispatch]);

  return (
    <div
      className="pointer-events-none fixed inset-x-3 top-3 z-[60] flex flex-col gap-2 sm:inset-x-auto sm:bottom-4 sm:right-4 sm:top-auto sm:w-96"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const tone = TONES[toast.tone];
        const Icon = tone.icon;
        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-lg border border-line bg-surface px-3.5 py-3 shadow-overlay animate-fade-in"
          >
            <Icon className={cn('mt-0.5 size-4 shrink-0', tone.className)} aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{toast.message}</p>
              {toast.detail && <p className="mt-0.5 text-xs text-muted">{toast.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => dispatch(dismissToast(toast.id))}
              className="-m-1 grid size-6 shrink-0 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="size-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
