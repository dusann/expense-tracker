// Opened from Overview's recurring banner: generated entries still waiting for an amount.
import { generatedSummary } from '@expense-tracker/core/db/recurring';
import { getMonthStartDay } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { periodKeyFor } from '@expense-tracker/core/lib/dates';
import { ChevronRight, Repeat } from 'lucide-react';
import { useNavigate } from 'react-router';

import { Dialog } from '@/components/Dialog';
import { useDialogs } from '@/store/dialogs';

export function NeedsAmountDialog({ onClose }: { onClose: () => void }) {
  const open = useDialogs((s) => s.open);
  const navigate = useNavigate();
  const pending = useDbQuery((db) => {
    const key = periodKeyFor(new Date(), getMonthStartDay(db));
    return generatedSummary(db, key).needsAmount;
  });

  return (
    <Dialog title="Needs an amount" onClose={onClose}>
      <div className="list">
        {pending.length === 0 ? (
          <p className="t-meta muted">All recurring expenses have an amount.</p>
        ) : (
          pending.map((entry) => {
            const name = entry.note ?? entry.categoryName ?? 'Recurring expense';
            return (
              <button
                key={entry.id}
                type="button"
                className="row row-flush"
                aria-label={`${name}, add amount`}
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
                <span className="row-amount t-body link-text">Add amount</span>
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
        All recurring expenses <ChevronRight size={16} aria-hidden />
      </button>
    </Dialog>
  );
}
