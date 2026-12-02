// F10 monthly budget for a month (applies from that month on, until changed).
import { getBudget, setBudget } from '@expense-tracker/core/db/budgets';
import { getDb } from '@expense-tracker/core/db/client';
import { getCurrency } from '@expense-tracker/core/db/repository';
import { formatMonthName, type PeriodKey } from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { AmountField } from '@/components/Fields';

export function BudgetDialog({ month, onClose }: { month: PeriodKey; onClose: () => void }) {
  const showToast = useUiStore((s) => s.showToast);
  const [initial] = useState(() => {
    const db = getDb();
    return { budget: getBudget(db, month), currency: getCurrency(db) };
  });
  const [amount, setAmount] = useState(
    initial.budget === null ? '' : inputFromMinor(initial.budget),
  );
  const amountMinor = parseAmountInput(amount);
  const valid = amountMinor !== null && amountMinor > 0;
  const monthName = formatMonthName(month);

  const save = (value: number | null) => {
    setBudget(getDb(), month, value);
    onClose();
    showToast({
      message:
        value === null
          ? `No budget from ${monthName}`
          : `Budget ${formatAmount(value)} ${initial.currency} a month`,
    });
  };

  return (
    <Dialog title="Monthly budget" onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) save(amountMinor);
        }}
      >
        <AmountField
          label="Budget each month"
          value={amount}
          onChange={setAmount}
          currency={initial.currency}
          autoFocus
        />
        <p className="t-meta muted">
          From {monthName} on, until you change it. Overview shows how much of it you’ve spent.
        </p>
        <div className="dialog-actions">
          {initial.budget !== null ? (
            <Button variant="secondary" onClick={() => save(null)}>
              Remove budget
            </Button>
          ) : null}
          <Button type="submit" disabled={!valid}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
