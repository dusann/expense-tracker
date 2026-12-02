// Modal dialog on the native <dialog> element: focus moves in and is trapped, Escape and the
// backdrop close it, focus returns to the opener. The web counterpart of the mobile sheets.
import { useI18n } from '@expense-tracker/core/i18n';
import { X } from 'lucide-react';
import { type ReactNode, useEffect, useRef } from 'react';

import { IconButton } from './Button';

type Props = {
  title: string;
  onClose: () => void;
  children: ReactNode;
  /** Icon buttons beside the close button (e.g. Delete). */
  headerActions?: ReactNode;
  wide?: boolean;
};

export function Dialog({ title, onClose, children, headerActions, wide }: Props) {
  const { t } = useI18n();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal?.();
    // showModal() focuses the first focusable element (Close); start on the main field instead.
    dialog?.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    return () => dialog?.close?.();
  }, []);

  return (
    <dialog
      ref={ref}
      className={wide ? 'dialog dialog-wide' : 'dialog'}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the backdrop lands on the <dialog> itself.
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="dialog-head">
        <h2 className="t-sheet-title">{title}</h2>
        <div className="dialog-head-actions">
          {headerActions}
          <IconButton icon={X} label={t('common.close')} onClick={onClose} />
        </div>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
