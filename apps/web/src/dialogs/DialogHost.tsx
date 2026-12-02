import { useDialogs } from '@/store/dialogs';

import { BudgetDialog } from './BudgetDialog';
import { ExpenseDialog } from './ExpenseDialog';
import { NeedsAmountDialog } from './NeedsAmountDialog';
import { ScanReceiptDialog } from './ScanReceiptDialog';
import { SupportDialog } from './SupportDialog';

/** Renders the dialog opened through the dialog store (one at a time). */
export function DialogHost() {
  const dialog = useDialogs((s) => s.dialog);
  const close = useDialogs((s) => s.close);
  if (!dialog) return null;
  switch (dialog.kind) {
    case 'expense':
      // key: a different expense (or a new one) gets fresh state.
      return (
        <ExpenseDialog
          key={dialog.id ?? dialog.receipt?.receiptRef ?? 'new'}
          id={dialog.id}
          receipt={dialog.receipt}
          onClose={close}
        />
      );
    case 'budget':
      return <BudgetDialog key={dialog.month} month={dialog.month} onClose={close} />;
    case 'needsAmount':
      return <NeedsAmountDialog onClose={close} />;
    case 'scanReceipt':
      return <ScanReceiptDialog onClose={close} />;
    case 'support':
      return <SupportDialog onClose={close} />;
  }
}
