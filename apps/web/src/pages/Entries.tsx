// F3 Entries: every expense (all time, like mobile), newest first, grouped by day with day totals. Filter by
// category with chips (or /entries?group=<id>). Click a row to edit; the row's delete button (the
// desktop stand-in for mobile's swipe) soft-deletes it with an Undo toast.
import '@/styles/entries.css';

import { getDb } from '@expense-tracker/core/db/client';
import {
  dailyTotals,
  deleteExpense,
  getCurrency,
  listExpenses,
  listGroups,
  restoreExpense,
} from '@expense-tracker/core/db/repository';
import { groupByDay } from '@expense-tracker/core/domain/entries';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { ALL_TIME, formatDayHeader } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router';

import { Button, IconButton } from '@/components/Button';
import { ExpenseRow } from '@/components/ExpenseRow';
import { GroupDot } from '@/components/GroupDot';
import { PageHeader } from '@/components/PageHeader';
import { useDialogs } from '@/store/dialogs';

/** Rows read per page, as on mobile: one big result would hit web's ~1 MB cap on sync reads. */
const PAGE_SIZE = 100;

export function EntriesPage() {
  const now = new Date();
  const { t, locale } = useI18n();
  const [params, setParams] = useSearchParams();
  const groupId = params.get('group') || undefined;
  const open = useDialogs((s) => s.open);
  const showToast = useUiStore((s) => s.showToast);

  // How many rows are loaded; starts over when the filter changes.
  const scope = groupId ?? '';
  const [paging, setPaging] = useState({ scope, limit: PAGE_SIZE });
  const limit = paging.scope === scope ? paging.limit : PAGE_SIZE;

  const groups = useDbQuery(listGroups);
  const data = useDbQuery((db) => ({
    rows: Array.from({ length: limit / PAGE_SIZE }, (_, page) =>
      listExpenses(db, ALL_TIME, { groupId, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    ).flat(),
    // Day totals come from SQL, so a partly loaded day still shows its whole total.
    totals: dailyTotals(db, ALL_TIME, { groupId }),
    currency: getCurrency(db),
  }));
  const sections = groupByDay(data.rows, data.totals);
  const groupName = groups.find((g) => g.id === groupId)?.name;
  const hasMore = data.rows.length === limit;

  const selectGroup = (id: string | undefined) =>
    setParams(id ? { group: id } : {}, { replace: true });

  const remove = (id: string) => {
    deleteExpense(getDb(), id);
    showToast({
      message: t('entries.deleted'),
      actionLabel: t('common.undo'),
      onAction: () => restoreExpense(getDb(), id),
    });
  };

  const emptyText = groupName
    ? t('entries.emptyGroup', { group: groupName })
    : t('entries.emptyWeb');

  return (
    <div className="page">
      <PageHeader title={t('entries.title')} />

      <div className="chips" role="group" aria-label={t('entries.filterByCategory')}>
        <button
          type="button"
          className="chip t-body"
          aria-pressed={!groupId}
          onClick={() => selectGroup(undefined)}
        >
          {t('common.all')}
        </button>
        {groups.map((g) => (
          <button
            key={g.id}
            type="button"
            className="chip t-body"
            aria-pressed={g.id === groupId}
            onClick={() => selectGroup(g.id === groupId ? undefined : g.id)}
          >
            <GroupDot color={g.color} />
            {g.name}
          </button>
        ))}
      </div>

      {sections.length === 0 ? (
        <div className="card">
          <p className="empty t-meta">{emptyText}</p>
        </div>
      ) : (
        <div className="entries-days">
          {sections.map((section) => {
            const title = formatDayHeader(section.day, now, locale);
            const total = `${formatAmount(section.totalMinor)} ${data.currency}`;
            return (
              <section key={section.day} className="entries-day">
                <h2 className="entries-day-header" aria-label={`${title}, ${total}`}>
                  <span className="t-label">{title}</span>
                  <span className="t-label-amount">{total}</span>
                </h2>
                <ul className="list card entries-card">
                  {section.data.map((expense) => {
                    const name = expense.categoryName ?? t('common.uncategorized');
                    const amount =
                      expense.status === 'needs_amount'
                        ? t('common.needsAnAmount')
                        : `${formatAmount(expense.amountMinor)} ${expense.currency}`;
                    return (
                      <li key={expense.id} className="entries-item">
                        <ExpenseRow
                          expense={expense}
                          now={now}
                          timeOnly
                          onOpen={() => open({ kind: 'expense', id: expense.id })}
                        />
                        <IconButton
                          icon={Trash2}
                          label={t('entries.deleteLabel', { name, amount })}
                          className="entries-delete"
                          onClick={() => remove(expense.id)}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          {hasMore ? (
            <Button
              variant="secondary"
              className="entries-more"
              onClick={() => setPaging({ scope, limit: limit + PAGE_SIZE })}
            >
              {t('entries.showMore')}
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}
