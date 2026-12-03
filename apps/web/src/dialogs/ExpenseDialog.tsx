// F1 quick add (and edit with an id): amount focused, Enter saves. Same rules as the mobile sheet.
// F12: opened with a scanned receipt, amount and date are filled in, the shop's last category is
// pre-selected, and a receipt that was already added offers to open that expense instead.
import { getDb } from '@expense-tracker/core/db/client';
import {
  addExpense,
  deleteExpense,
  getCurrency,
  getExpense,
  listCategories,
  listChipGroups,
  restoreExpense,
  restoreExpenseSnapshot,
  updateExpense,
} from '@expense-tracker/core/db/repository';
import { findReceiptExpense, receiptCategory } from '@expense-tracker/core/db/receipts';
import { getActiveTrip, getTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatWhen, toLocalIso } from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import type { FiscalReceipt } from '@expense-tracker/core/receipts/fiscalQr';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button, IconButton } from '@/components/Button';
import { CategoryChips } from '@/components/CategoryChips';
import { Dialog } from '@/components/Dialog';
import { AmountField, CheckRow, DateTimeField, TextField } from '@/components/Fields';
import { useDialogs } from '@/store/dialogs';

type Props = { id?: string; receipt?: FiscalReceipt; onClose: () => void };

export function ExpenseDialog({ id, receipt: scanned, onClose }: Props) {
  const { t, locale } = useI18n();
  const open = useDialogs((s) => s.open);
  const showToast = useUiStore((s) => s.showToast);
  // Read once when the dialog opens: edits must not be overwritten by live updates.
  const [initial] = useState(() => {
    const db = getDb();
    const existing = id ? getExpense(db, id) : undefined;
    const receipt = existing ? undefined : scanned;
    const categoryId =
      existing?.categoryId ?? (receipt ? receiptCategory(db, receipt.shopId) : null);
    const category = categoryId
      ? listCategories(db, { includeArchived: true }).find((c) => c.id === categoryId)
      : undefined;
    // F9: a new expense joins the active trip by default; an existing one keeps its own trip.
    const trip = existing
      ? existing.tripId
        ? getTrip(db, existing.tripId)
        : undefined
      : getActiveTrip(db);
    return {
      existing,
      receipt,
      duplicate: receipt ? findReceiptExpense(db, receipt.receiptRef) : null,
      groupId: category ? (category.parentId ?? category.id) : null,
      currency: getCurrency(db),
      trip,
      now: toLocalIso(new Date()),
    };
  });
  const { existing, receipt, duplicate, currency } = initial;
  const groups = useDbQuery(listChipGroups);
  const [input, setInput] = useState(() => {
    const minor = existing?.amountMinor ?? receipt?.amountMinor;
    return minor === undefined ? '' : inputFromMinor(minor);
  });
  const [groupId, setGroupId] = useState<string | null>(initial.groupId);
  const [note, setNote] = useState(existing?.note ?? '');
  const [spentAt, setSpentAt] = useState<string | null>(
    existing?.spentAt ?? receipt?.spentAt ?? null,
  );
  const [onTrip, setOnTrip] = useState(initial.trip !== undefined);
  const tripId = onTrip && initial.trip ? initial.trip.id : null;
  const amountMinor = parseAmountInput(input);
  const canSave = amountMinor !== null && amountMinor > 0;

  /** The receipt was added before: open that expense instead of adding it twice. */
  const openDuplicate = () => {
    if (duplicate) open({ kind: 'expense', id: duplicate.id });
  };

  const save = () => {
    if (duplicate) return openDuplicate();
    if (!canSave) return;
    const db = getDb();
    // Keep a subcategory (e.g. Utilities) unless the user picked a different category.
    const categoryId = existing && groupId === initial.groupId ? existing.categoryId : groupId;
    if (existing) {
      updateExpense(db, existing.id, {
        amountMinor,
        categoryId,
        note,
        spentAt: spentAt ?? existing.spentAt,
        tripId,
      });
      onClose();
      showToast({
        message: t('expense.updated'),
        actionLabel: t('common.undo'),
        onAction: () => restoreExpenseSnapshot(getDb(), existing),
      });
    } else {
      // An untouched date means "now" at the moment of saving.
      const row = addExpense(db, {
        amountMinor,
        categoryId,
        note,
        spentAt: spentAt ?? undefined,
        tripId,
        receiptRef: receipt?.receiptRef,
        shopId: receipt?.shopId,
      });
      onClose();
      showToast({
        message: t('expense.saved', { amount: formatAmount(row.amountMinor), currency }),
        actionLabel: t('common.undo'),
        onAction: () => deleteExpense(getDb(), row.id),
      });
    }
  };

  const remove = () => {
    if (!existing) return;
    deleteExpense(getDb(), existing.id);
    onClose();
    showToast({
      message: t('expense.deleted'),
      actionLabel: t('common.undo'),
      onAction: () => restoreExpense(getDb(), existing.id),
    });
  };

  return (
    <Dialog
      title={existing ? t('expense.edit') : t('expense.new')}
      onClose={onClose}
      headerActions={
        existing ? <IconButton icon={Trash2} label={t('expense.delete')} onClick={remove} /> : null
      }
    >
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <AmountField
          label={t('common.amount')}
          value={input}
          onChange={setInput}
          currency={currency}
          autoFocus
          large
        />
        <div className="field">
          <span className="field-label t-label">{t('expense.categoryOptional')}</span>
          <CategoryChips
            groups={groups}
            value={groupId}
            onChange={setGroupId}
            label={t('common.category')}
          />
        </div>
        {initial.trip ? (
          <CheckRow
            title={t('expense.partOfTrip', { name: initial.trip.name })}
            subtitle={t('expense.tripCountsInMonth')}
            value={onTrip}
            onChange={setOnTrip}
          />
        ) : null}
        <div className="grid grid-2">
          <TextField
            label={t('common.note')}
            value={note}
            onChange={setNote}
            placeholder={t('common.optional')}
            maxLength={120}
          />
          <DateTimeField
            label={t('common.date')}
            value={spentAt ?? initial.now}
            onChange={setSpentAt}
          />
        </div>
        {receipt ? (
          <p
            className={duplicate ? 'receipt-note t-meta field-error' : 'receipt-note t-meta muted'}
            role={duplicate ? 'alert' : undefined}
          >
            {duplicate
              ? t('receipts.alreadyAdded', {
                  date: formatWhen(duplicate.spentAt, new Date(), { withTime: 'always', locale }),
                })
              : t('receipts.fromReceipt', {
                  date: formatWhen(receipt.spentAt, new Date(), { withTime: 'always', locale }),
                })}
          </p>
        ) : null}
        {duplicate ? (
          <Button type="submit" large block>
            {t('receipts.openExisting')}
          </Button>
        ) : (
          <Button type="submit" large block disabled={!canSave}>
            {t('common.save')}
          </Button>
        )}
      </form>
    </Dialog>
  );
}
