// F8 New / edit recurring expense (the mobile sheet as a dialog). Edit mode adds Pause (check row)
// and Delete (header icon, with Undo).
import { getDb } from '@expense-tracker/core/db/client';
import {
  addRecurring,
  deleteRecurring,
  getRecurring,
  recurringOverview,
  restoreRecurring,
  updateRecurring,
} from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  listCategories,
  listGroups,
} from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import {
  formatDayMonth,
  formatMonthName,
  periodKeyFor,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';

import { Button, IconButton } from '@/components/Button';
import { CategoryChips } from '@/components/CategoryChips';
import { Dialog } from '@/components/Dialog';
import { AmountField, CheckRow, TextField } from '@/components/Fields';
import { Segmented } from '@/components/Segmented';

type AmountKind = 'fixed' | 'varies';

/** The category most template items use (normally Recurring Expenses): the default for new items. */
function defaultGroupId(): string | undefined {
  const db = getDb();
  const counts = new Map<string, number>();
  for (const c of recurringOverview(db).categories) {
    for (const item of c.items) counts.set(item.groupId, (counts.get(item.groupId) ?? 0) + 1);
  }
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return top?.[0] ?? listGroups(db)[0]?.id;
}

export function RecurringDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const showToast = useUiStore((s) => s.showToast);
  const subcategoryLabelId = useId();

  // Read once when the dialog opens.
  const [initial] = useState(() => {
    const db = getDb();
    const item = id ? getRecurring(db, id) : undefined;
    const category = item
      ? listCategories(db, { includeArchived: true }).find((c) => c.id === item.categoryId)
      : undefined;
    const monthStartDay = getMonthStartDay(db);
    const current = periodKeyFor(new Date(), monthStartDay);
    return {
      item,
      groupId: category ? (category.parentId ?? category.id) : defaultGroupId(),
      categoryId: item?.categoryId,
      currency: getCurrency(db),
      currentName: formatMonthName(current),
      nextStart: formatDayMonth(periodRange(shiftPeriod(current, 1), monthStartDay).start),
    };
  });
  const { item, currency } = initial;
  const categories = useDbQuery((db) => listCategories(db));

  const [name, setName] = useState(item?.name ?? '');
  const [kind, setKind] = useState<AmountKind>(
    item && item.defaultAmountMinor === null ? 'varies' : 'fixed',
  );
  const [amount, setAmount] = useState(
    item?.defaultAmountMinor ? inputFromMinor(item.defaultAmountMinor) : '',
  );
  const [groupId, setGroupId] = useState(initial.groupId);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [alsoNow, setAlsoNow] = useState(false);
  const [paused, setPaused] = useState(item ? !item.active : false);

  const groups = categories.filter((c) => c.parentId === null);
  const subcategories = categories.filter((c) => c.parentId === groupId);
  // A category without subcategories is itself where the item is filed.
  const effectiveCategoryId =
    subcategories.length === 0
      ? groupId
      : subcategories.some((c) => c.id === categoryId)
        ? categoryId
        : subcategories[0]?.id;

  const amountMinor = kind === 'varies' ? null : parseAmountInput(amount);
  const canSave =
    name.trim().length > 0 &&
    effectiveCategoryId !== undefined &&
    (kind === 'varies' || amountMinor !== null);

  const save = () => {
    if (!canSave || !effectiveCategoryId) return;
    const db = getDb();
    const input = { name, defaultAmountMinor: amountMinor, categoryId: effectiveCategoryId };
    if (item) {
      updateRecurring(db, item.id, { ...input, active: !paused });
      onClose();
      showToast({ message: `Saved ${name.trim()}` });
    } else {
      addRecurring(db, input, { alsoCurrentPeriod: alsoNow });
      onClose();
      showToast({ message: `Added ${name.trim()}` });
    }
  };

  const remove = () => {
    if (!item) return;
    const deleted = deleteRecurring(getDb(), item.id);
    onClose();
    showToast({
      message: `Deleted ${item.name}`,
      actionLabel: 'Undo',
      onAction: () => restoreRecurring(getDb(), deleted),
    });
  };

  return (
    <Dialog
      title={item ? 'Edit recurring expense' : 'New recurring expense'}
      onClose={onClose}
      headerActions={
        item ? <IconButton icon={Trash2} label="Delete recurring expense" onClick={remove} /> : null
      }
    >
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          placeholder="e.g. Netflix"
          autoFocus={!item}
          maxLength={60}
          autoComplete="off"
        />

        <div className="field rec-amount">
          <span className="field-label t-field-label" aria-hidden>
            Amount each month
          </span>
          <Segmented
            label="Fixed or varying amount"
            options={[
              { value: 'fixed', label: 'Fixed amount' },
              { value: 'varies', label: 'Varies' },
            ]}
            value={kind}
            onChange={setKind}
          />
          {kind === 'fixed' ? (
            <AmountField
              label="Amount each month"
              value={amount}
              onChange={setAmount}
              currency={currency}
            />
          ) : null}
          <p className="t-small muted">
            Choose Varies for bills like tax — you’ll be asked for the amount each month.
          </p>
        </div>

        <div className="field">
          <span className="field-label t-field-label" aria-hidden>
            Category
          </span>
          <CategoryChips
            groups={groups}
            value={groupId ?? null}
            // Required here: picking the selected chip again keeps it.
            onChange={(next) => next && setGroupId(next)}
            label="Category"
          />
        </div>

        {subcategories.length > 0 ? (
          <div className="field">
            <span id={subcategoryLabelId} className="field-label t-field-label">
              Subcategory
            </span>
            <div className="chips" role="group" aria-labelledby={subcategoryLabelId}>
              {subcategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="chip t-body"
                  aria-pressed={c.id === effectiveCategoryId}
                  onClick={() => setCategoryId(c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {item ? (
          <CheckRow
            title="Paused"
            subtitle="Skipped each month until you turn this off"
            value={paused}
            onChange={setPaused}
          />
        ) : (
          <CheckRow
            title={`Also add to ${initial.currentName}`}
            subtitle={`Otherwise it starts on ${initial.nextStart}`}
            value={alsoNow}
            onChange={setAlsoNow}
          />
        )}

        <Button type="submit" large block disabled={!canSave}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}
