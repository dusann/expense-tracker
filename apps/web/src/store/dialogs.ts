// Dialogs opened from anywhere in the web app (sidebar, Overview, Entries…). Page-only dialogs
// keep their own state.
import type { PeriodKey } from '@expense-tracker/core/lib/dates';
import type { FiscalReceipt } from '@expense-tracker/core/receipts/fiscalQr';
import { create } from 'zustand';

export type DialogSpec =
  /** receipt: F12, a new expense filled in from a scanned receipt. */
  | { kind: 'expense'; id?: string; receipt?: FiscalReceipt }
  | { kind: 'budget'; month: PeriodKey }
  | { kind: 'needsAmount' }
  | { kind: 'scanReceipt' }
  | { kind: 'support' };

type DialogState = {
  dialog: DialogSpec | null;
  open: (dialog: DialogSpec) => void;
  close: () => void;
};

export const useDialogs = create<DialogState>((set) => ({
  dialog: null,
  open: (dialog) => set({ dialog }),
  close: () => set({ dialog: null }),
}));
