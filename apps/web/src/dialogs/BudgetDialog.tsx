// F10 monthly budget for a month (applies from that month on, until changed).
import { getBudget, setBudget } from '@expense-tracker/core/db/budgets';
import { getDb } from '@expense-tracker/core/db/client';
import { getCurrency } from '@expense-tracker/core/db/repository';
import { formatMonthName, type PeriodKey } from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import { useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { AmountField } from '@/components/Fields';

export function BudgetDialog({ month, onClose }: { month: PeriodKey; onClose: () => void }) {
  const { t, locale } = useI18n();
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
  const monthName = formatMonthName(month, locale);

  const save = (value: number | null) => {
    setBudget(getDb(), month, value);
    onClose();
    showToast({
      message:
        value === null
          ? t('expense.noBudgetFrom', { month: monthName })
          : t('expense.budgetPerMonth', {
              amount: formatAmount(value),
              currency: initial.currency,
            }),
    });
  };

  return (
    <Dialog title={t('expense.monthlyBudget')} onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) save(amountMinor);
        }}
      >
        <AmountField
          label={t('expense.budgetEachMonth')}
          value={amount}
          onChange={setAmount}
          currency={initial.currency}
          autoFocus
        />
        <p className="t-meta muted">{t('expense.budgetHintOverview', { month: monthName })}</p>
        <div className="dialog-actions">
          {initial.budget !== null ? (
            <Button variant="secondary" onClick={() => save(null)}>
              {t('expense.removeBudget')}
            </Button>
          ) : null}
          <Button type="submit" disabled={!valid}>
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
