// F9 Trip: total, days, average per day, breakdown by category and the trip's entries by day.
// Rename, end (or continue) and delete (expenses kept, with Undo).
import '@/styles/trips.css';

import { getDb } from '@expense-tracker/core/db/client';
import { dailyTotals, getCurrency, listExpenses } from '@expense-tracker/core/db/repository';
import {
  deleteTrip,
  endTrip,
  restoreTrip,
  resumeTrip,
  tripSummary,
} from '@expense-tracker/core/db/trips';
import { percentShares } from '@expense-tracker/core/domain/aggregates';
import { groupByDay } from '@expense-tracker/core/domain/entries';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { ALL_TIME, formatDayHeader, formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { formatAmount, roundToWhole } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { desktop, groupColors } from '@expense-tracker/core/theme/tokens';
import { ChevronLeft, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { Button, IconButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Donut } from '@/components/Donut';
import { ExpenseRow } from '@/components/ExpenseRow';
import { GroupDot } from '@/components/GroupDot';
import { PageHeader } from '@/components/PageHeader';
import { TripDialog } from '@/dialogs/TripDialog';
import { useDialogs } from '@/store/dialogs';

function BackToTrips() {
  const { t } = useI18n();
  return (
    <Link to="/trips" className="inline-link t-body">
      <ChevronLeft size={18} aria-hidden />
      {t('trips.title')}
    </Link>
  );
}

export function TripPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const now = new Date();
  const showToast = useUiStore((s) => s.showToast);
  const open = useDialogs((s) => s.open);
  const [renaming, setRenaming] = useState(false);
  const data = useDbQuery((db) => ({
    summary: tripSummary(db, id, now),
    currency: getCurrency(db),
    rows: listExpenses(db, ALL_TIME, { tripId: id }),
    totals: dailyTotals(db, ALL_TIME, { tripId: id }),
  }));
  const { summary, currency } = data;

  if (!summary) {
    return (
      <div className="page trips-page">
        <BackToTrips />
        <PageHeader title={t('trips.notFound')} />
        <Card padded>
          <div className="trip-missing">
            <p className="t-body muted">{t('trips.notFoundText')}</p>
            <Link to="/trips" className="btn btn-secondary t-button-secondary">
              {t('trips.backToTrips')}
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { trip } = summary;
  const active = trip.endedAt === null;
  const span = formatSpan(trip.startedAt, trip.endedAt ?? toLocalIso(now), locale);
  const dayWord = t('trips.dayWord', { count: summary.days });
  const perDay = roundToWhole(summary.perDayMinor);
  const shares = percentShares(summary.byGroup.map((g) => g.totalMinor));
  const groups = summary.byGroup.map((g, i) => ({
    ...g,
    name: g.name ?? t('common.uncategorized'),
    share: shares[i] ?? 0,
  }));
  const sections = groupByDay(data.rows, data.totals);

  const remove = () => {
    const deleted = deleteTrip(getDb(), trip.id);
    void navigate('/trips');
    showToast({
      message: t('trips.deleted', { name: trip.name }),
      actionLabel: t('common.undo'),
      onAction: () => restoreTrip(getDb(), deleted),
    });
  };

  const end = () => {
    endTrip(getDb(), trip.id);
    showToast({
      message: t('trips.ended', { name: trip.name }),
      actionLabel: t('common.undo'),
      onAction: () => resumeTrip(getDb(), trip.id),
    });
  };

  return (
    <div className="page trips-page">
      <BackToTrips />
      <PageHeader title={trip.name}>
        {active ? (
          <Button variant="secondary" onClick={end}>
            {t('trips.end')}
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => resumeTrip(getDb(), trip.id)}>
            {t('trips.continue')}
          </Button>
        )}
        <IconButton icon={Pencil} label={t('trips.rename')} onClick={() => setRenaming(true)} />
        <IconButton icon={Trash2} label={t('trips.delete')} onClick={remove} />
      </PageHeader>

      <section className="card trip-summary" aria-label={t('trips.summary')}>
        <p className="t-meta muted">
          {active ? <span className="tag t-tag trip-tag-active">{t('trips.onNow')}</span> : null}{' '}
          {span}
        </p>
        <dl className="trip-stats">
          <div className="trip-stat">
            <dt className="t-label muted">{t('common.total')}</dt>
            <dd>
              <span className="t-kpi">{formatAmount(summary.totalMinor)}</span>{' '}
              <span className="t-body muted">{currency}</span>
            </dd>
          </div>
          <div className="trip-stat">
            <dt className="t-label muted">{t('trips.days')}</dt>
            <dd>
              <span className="t-kpi">{summary.days}</span>{' '}
              <span className="t-body muted">{dayWord}</span>
            </dd>
          </div>
          <div className="trip-stat">
            <dt className="t-label muted">{t('trips.averagePerDay')}</dt>
            <dd>
              <span className="t-kpi">{formatAmount(perDay)}</span>{' '}
              <span className="t-body muted">{currency}</span>
            </dd>
          </div>
        </dl>
        <p className="t-meta muted">{t('trips.countedNote')}</p>
      </section>

      <div className="grid grid-2 trip-grid">
        <Card title={t('trips.byCategory')}>
          {groups.length === 0 ? (
            <p className="empty t-meta">{t('trips.noExpenses')}</p>
          ) : (
            <div className="by-category">
              <Donut
                size={desktop.donut}
                segments={groups.map((g) => ({
                  value: g.totalMinor,
                  color: g.color ?? groupColors.uncategorized,
                }))}
                label={t('trips.donutLabel', {
                  list: groups.map((g) => `${g.name} ${g.share}%`).join(', '),
                })}
              >
                <span className="t-donut-center">{formatAmount(summary.totalMinor)}</span>
                <span className="t-meta muted">{t('trips.spent', { currency })}</span>
              </Donut>
              <div className="category-list">
                {groups.map((g) => (
                  <div
                    key={g.groupId ?? 'uncategorized'}
                    className="row row-compact row-static"
                    aria-label={`${g.name}, ${g.share}%, ${formatAmount(g.totalMinor)} ${currency}`}
                  >
                    <GroupDot color={g.color} />
                    <span className="row-main t-row-title">{g.name}</span>
                    <span className="t-small-number muted">{g.share}%</span>
                    <span className="t-row-amount amount-col">{formatAmount(g.totalMinor)}</span>
                  </div>
                ))}
                <div
                  className="sum-row row-compact"
                  aria-label={`${t('common.sum')} ${formatAmount(summary.totalMinor)} ${currency}`}
                >
                  <span className="t-row-title-strong">{t('common.sum')}</span>
                  <span className="t-sum-amount">{formatAmount(summary.totalMinor)}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card title={t('trips.entries')}>
          {sections.length === 0 ? (
            <p className="empty t-meta">{t(active ? 'trips.addedWhileOn' : 'trips.noEntries')}</p>
          ) : (
            sections.map((section) => {
              const header = formatDayHeader(section.day, now, locale);
              return (
                <section key={section.day} className="trip-day" aria-label={header}>
                  <h3 className="trip-day-header">
                    <span className="t-label muted">{header}</span>
                    <span className="t-label-amount muted">
                      {formatAmount(section.totalMinor)} {currency}
                    </span>
                  </h3>
                  <div className="list">
                    {section.data.map((expense) => (
                      <ExpenseRow
                        key={expense.id}
                        expense={{ ...expense, tripName: null }}
                        now={now}
                        timeOnly
                        onOpen={() => open({ kind: 'expense', id: expense.id })}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </Card>
      </div>

      {renaming ? <TripDialog id={trip.id} onClose={() => setRenaming(false)} /> : null}
    </div>
  );
}
