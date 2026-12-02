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
  return (
    <Link to="/trips" className="inline-link t-body">
      <ChevronLeft size={18} aria-hidden />
      Trips
    </Link>
  );
}

export function TripPage() {
  const { id = '' } = useParams<{ id: string }>();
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
        <PageHeader title="Trip not found" />
        <Card padded>
          <div className="trip-missing">
            <p className="t-body muted">
              This trip doesn’t exist any more. It may have been deleted.
            </p>
            <Link to="/trips" className="btn btn-secondary t-button-secondary">
              Back to trips
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  const { trip } = summary;
  const active = trip.endedAt === null;
  const span = formatSpan(trip.startedAt, trip.endedAt ?? toLocalIso(now));
  const dayWord = summary.days === 1 ? 'day' : 'days';
  const perDay = roundToWhole(summary.perDayMinor);
  const shares = percentShares(summary.byGroup.map((g) => g.totalMinor));
  const groups = summary.byGroup.map((g, i) => ({
    ...g,
    name: g.name ?? 'Uncategorized',
    share: shares[i] ?? 0,
  }));
  const sections = groupByDay(data.rows, data.totals);

  const remove = () => {
    const deleted = deleteTrip(getDb(), trip.id);
    void navigate('/trips');
    showToast({
      message: `Deleted ${trip.name} (expenses kept)`,
      actionLabel: 'Undo',
      onAction: () => restoreTrip(getDb(), deleted),
    });
  };

  const end = () => {
    endTrip(getDb(), trip.id);
    showToast({
      message: `${trip.name} ended`,
      actionLabel: 'Undo',
      onAction: () => resumeTrip(getDb(), trip.id),
    });
  };

  return (
    <div className="page trips-page">
      <BackToTrips />
      <PageHeader title={trip.name}>
        {active ? (
          <Button variant="secondary" onClick={end}>
            End trip
          </Button>
        ) : (
          <Button variant="secondary" onClick={() => resumeTrip(getDb(), trip.id)}>
            Continue this trip
          </Button>
        )}
        <IconButton icon={Pencil} label="Rename trip" onClick={() => setRenaming(true)} />
        <IconButton icon={Trash2} label="Delete trip" onClick={remove} />
      </PageHeader>

      <section className="card trip-summary" aria-label="Trip summary">
        <p className="t-meta muted">
          {active ? <span className="tag t-tag trip-tag-active">On now</span> : null} {span}
        </p>
        <dl className="trip-stats">
          <div className="trip-stat">
            <dt className="t-label muted">Total</dt>
            <dd>
              <span className="t-kpi">{formatAmount(summary.totalMinor)}</span>{' '}
              <span className="t-body muted">{currency}</span>
            </dd>
          </div>
          <div className="trip-stat">
            <dt className="t-label muted">Days</dt>
            <dd>
              <span className="t-kpi">{summary.days}</span>{' '}
              <span className="t-body muted">{dayWord}</span>
            </dd>
          </div>
          <div className="trip-stat">
            <dt className="t-label muted">Average per day</dt>
            <dd>
              <span className="t-kpi">{formatAmount(perDay)}</span>{' '}
              <span className="t-body muted">{currency}</span>
            </dd>
          </div>
        </dl>
        <p className="t-meta muted">Counted in the monthly totals as usual.</p>
      </section>

      <div className="grid grid-2 trip-grid">
        <Card title="By category">
          {groups.length === 0 ? (
            <p className="empty t-meta">No expenses on this trip yet.</p>
          ) : (
            <div className="by-category">
              <Donut
                size={desktop.donut}
                segments={groups.map((g) => ({
                  value: g.totalMinor,
                  color: g.color ?? groupColors.uncategorized,
                }))}
                label={`Trip spending by category: ${groups
                  .map((g) => `${g.name} ${g.share}%`)
                  .join(', ')}`}
              >
                <span className="t-donut-center">{formatAmount(summary.totalMinor)}</span>
                <span className="t-meta muted">{currency} spent</span>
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
                  aria-label={`Sum ${formatAmount(summary.totalMinor)} ${currency}`}
                >
                  <span className="t-row-title-strong">Sum</span>
                  <span className="t-sum-amount">{formatAmount(summary.totalMinor)}</span>
                </div>
              </div>
            </div>
          )}
        </Card>

        <Card title="Entries">
          {sections.length === 0 ? (
            <p className="empty t-meta">
              {active
                ? 'New expenses are added to this trip while it’s on.'
                : 'No entries on this trip.'}
            </p>
          ) : (
            sections.map((section) => {
              const header = formatDayHeader(section.day, now);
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
