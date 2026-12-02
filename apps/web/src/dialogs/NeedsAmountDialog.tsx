// Opened from Overview's recurring banner: generated entries still waiting for an amount.
import { generatedSummary } from '@expense-tracker/core/db/recurring';
import { getMonthStartDay } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { ChevronRight, Repeat } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Dialog } from '@/components/Dialog';
import { useDialogs } from '@/store/dialogs';

export function NeedsAmountDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const open = useDialogs((s) => s.open);
  const navigate = useNavigate();
  const pending = useDbQuery((db) => {
    const key = periodKeyFor(new Date(), getMonthStartDay(db));
    return generatedSummary(db, key).needsAmount;
  });

  return (
    <Dialog title={t('expense.needsAmountTitle')} onClose={onClose}>
      <div className="list">
        {pending.length === 0 ? (
          <p className="t-meta muted">{t('expense.allHaveAmount')}</p>
        ) : (
          pending.map((entry) => {
            const name = entry.note ?? entry.categoryName ?? t('expense.recurringExpense');
            return (
              <button
                key={entry.id}
                type="button"
                className="row row-flush"
                aria-label={t('expense.addAmountFor', { name })}
                // Swap this dialog for the expense dialog.
                onClick={() => open({ kind: 'expense', id: entry.id })}
              >
                <span className="icon-tile icon-tile-recurring" aria-hidden>
                  <Repeat size={18} strokeWidth={1.75} />
                </span>
                <span className="row-main">
                  <span className="t-row-title">{name}</span>
                  {entry.categoryName && entry.categoryName !== name ? (
                    <span className="t-small muted">{entry.categoryName}</span>
                  ) : null}
                </span>
                <span className="row-amount t-body link-text">{t('common.addAmount')}</span>
              </button>
            );
          })
        )}
      </div>
      <button
        type="button"
        className="link-btn t-body inline-link"
        onClick={() => {
          onClose();
          void navigate('/recurring');
        }}
      >
        {t('expense.allRecurring')} <ChevronRight size={16} aria-hidden />
      </button>
    </Dialog>
  );
}
