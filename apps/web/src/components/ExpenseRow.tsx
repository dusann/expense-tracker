import type { ExpenseRow as Row } from '@expense-tracker/core/db/repository';
import { formatTime, formatWhen } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';

import { GroupDot } from './GroupDot';

type Props = {
  expense: Row;
  now: Date;
  /** Under a day header the day is implied: show only the time. */
  timeOnly?: boolean;
  onOpen: () => void;
};

/** Colour dot · category + "note · trip · when" · amount. The whole row opens the expense. */
export function ExpenseRow({ expense, now, timeOnly, onOpen }: Props) {
  const title = expense.categoryName ?? 'Uncategorized';
  const when = timeOnly ? formatTime(expense.spentAt) : formatWhen(expense.spentAt, now);
  const meta = [expense.note, expense.tripName, when].filter(Boolean).join(' · ');
  const needsAmount = expense.status === 'needs_amount';
  const amount = needsAmount ? 'Add amount' : formatAmount(expense.amountMinor);
  return (
    <button
      type="button"
      className="row"
      aria-label={`${title}, ${needsAmount ? 'needs an amount' : `${amount} ${expense.currency}`}, ${meta}`}
      onClick={onOpen}
    >
      <GroupDot color={expense.color} />
      <span className="row-main">
        <span className="t-row-title">{title}</span>
        <span className="t-meta muted">{meta}</span>
      </span>
      <span className={needsAmount ? 'row-amount t-body link-text' : 'row-amount t-row-amount'}>
        {amount}
      </span>
    </button>
  );
}
