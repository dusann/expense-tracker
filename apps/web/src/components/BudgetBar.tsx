// The budget line in the total card: "62% of budget · 45.000 left" over a progress bar, or a
// "Set a monthly budget" link when there is none. Both open the budget dialog (F10).
import { useI18n } from '@expense-tracker/core/i18n';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, size } from '@expense-tracker/core/theme/tokens';
import { Target } from 'lucide-react';

type Props = {
  totalMinor: number;
  /** null = no budget for this month. */
  budgetMinor: number | null;
  currency: string;
  onPress: () => void;
};

export function BudgetBar({ totalMinor, budgetMinor, currency, onPress }: Props) {
  const { t } = useI18n();
  if (budgetMinor === null) {
    return (
      <button type="button" className="link-btn budget-set t-body" onClick={onPress}>
        <Target size={size.iconSmall} strokeWidth={2} aria-hidden /> {t('expense.setBudget')}
      </button>
    );
  }
  const percent = Math.round((totalMinor * 100) / budgetMinor);
  const over = totalMinor > budgetMinor;
  const rest = Math.abs(budgetMinor - totalMinor);
  const left = over ? t('expense.overBudget') : t('expense.percentOfBudget', { percent });
  const right = t(over ? 'expense.amountOver' : 'expense.amountLeft', {
    amount: formatAmount(rest),
  });
  const tone = over ? { color: colors.error } : undefined;

  return (
    <button
      type="button"
      className="budget-meter"
      aria-label={t(over ? 'expense.budgetLabelOver' : 'expense.budgetLabelLeft', {
        status: left,
        spent: formatAmount(totalMinor),
        budget: formatAmount(budgetMinor),
        rest: formatAmount(rest),
        currency,
      })}
      title={t('expense.changeBudget')}
      onClick={onPress}
    >
      <span className="budget-row">
        <span className="t-body" style={tone}>
          {left}
        </span>
        <span className="t-small-amount" style={tone}>
          {right}
        </span>
      </span>
      <span className="progress">
        <span
          style={{
            display: 'block',
            width: `${Math.min(percent, 100)}%`,
            background: over ? colors.error : undefined,
          }}
        />
      </span>
    </button>
  );
}
