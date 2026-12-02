// F1 quick add (and edit with an id): amount focused, Enter saves. Same rules as the mobile sheet.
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
import { getActiveTrip, getTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { toLocalIso } from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';

import { Button, IconButton } from '@/components/Button';
import { CategoryChips } from '@/components/CategoryChips';
import { Dialog } from '@/components/Dialog';
import { AmountField, CheckRow, DateTimeField, TextField } from '@/components/Fields';

export function ExpenseDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const { t } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  // Read once when the dialog opens: edits must not be overwritten by live updates.
  const [initial] = useState(() => {
    const db = getDb();
    const existing = id ? getExpense(db, id) : undefined;
    const category = existing?.categoryId
      ? listCategories(db, { includeArchived: true }).find((c) => c.id === existing.categoryId)
      : undefined;
    // F9: a new expense joins the active trip by default; an existing one keeps its own trip.
    const trip = existing
      ? existing.tripId
        ? getTrip(db, existing.tripId)
        : undefined
      : getActiveTrip(db);
    return {
      existing,
      groupId: category ? (category.parentId ?? category.id) : null,
      currency: getCurrency(db),
      trip,
      now: toLocalIso(new Date()),
    };
  });
  const { existing, currency } = initial;
  const groups = useDbQuery(listChipGroups);
  const [input, setInput] = useState(() => (existing ? inputFromMinor(existing.amountMinor) : ''));
  const [groupId, setGroupId] = useState<string | null>(initial.groupId);
  const [note, setNote] = useState(existing?.note ?? '');
  const [spentAt, setSpentAt] = useState<string | null>(existing?.spentAt ?? null);
  const [onTrip, setOnTrip] = useState(initial.trip !== undefined);
  const tripId = onTrip && initial.trip ? initial.trip.id : null;
  const amountMinor = parseAmountInput(input);
  const canSave = amountMinor !== null && amountMinor > 0;

  const save = () => {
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
        <Button type="submit" large block disabled={!canSave}>
          {t('common.save')}
        </Button>
      </form>
    </Dialog>
  );
}
