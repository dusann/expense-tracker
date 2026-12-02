import { useUiStore } from '@expense-tracker/core/store/ui';
import { motion } from '@expense-tracker/core/theme/tokens';
import { useEffect } from 'react';

/** The single toast (core store), bottom centre, with an optional action such as Undo. */
export function ToastHost() {
  const toast = useUiStore((s) => s.toast);
  const hideToast = useUiStore((s) => s.hideToast);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), motion.toastMs);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;
  return (
    <div className="toast t-body" role="status">
      <span>{toast.message}</span>
      {toast.actionLabel ? (
        <button
          type="button"
          className="toast-action t-row-title-strong"
          onClick={() => {
            toast.onAction?.();
            hideToast(toast.id);
          }}
        >
          {toast.actionLabel}
        </button>
      ) : null}
    </div>
  );
}
