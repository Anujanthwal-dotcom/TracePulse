import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUiStore } from '@/stores/ui-store';

export function Toaster() {
  const toasts = useUiStore((state) => state.toasts);
  const dismissToast = useUiStore((state) => state.dismissToast);

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((item) => (
        <div
          key={item.id}
          role="status"
          className={cn(
            'flex items-start gap-3 rounded-[var(--mp-radius-md)] border bg-surface p-3.5 shadow-[var(--mp-shadow-md)]',
            item.variant === 'error'
              ? 'border-brand-red-border'
              : item.variant === 'success'
                ? 'border-brand-green-border'
                : 'border-border-strong',
          )}
        >
          {item.variant === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
          ) : item.variant === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-green" />
          ) : (
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />
          )}

          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-ink">{item.title}</div>
            {item.description && (
              <p className="mt-0.5 text-xs text-ink-secondary leading-snug">{item.description}</p>
            )}
          </div>

          <button
            type="button"
            onClick={() => dismissToast(item.id)}
            aria-label="Dismiss notification"
            className="rounded-[var(--mp-radius-xs)] p-1 text-ink-muted hover:bg-subtle hover:text-ink cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
