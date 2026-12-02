// F9 Trips: every trip with its total, newest first; start a new one (ends the active trip).
import '@/styles/trips.css';

import { getCurrency } from '@expense-tracker/core/db/repository';
import { listTrips } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { ChevronRight, Plane, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { PageHeader } from '@/components/PageHeader';
import { TripDialog } from '@/dialogs/TripDialog';

export function TripsPage() {
  const { t, locale } = useI18n();
  const now = new Date();
  const [starting, setStarting] = useState(false);
  const data = useDbQuery((db) => ({ trips: listTrips(db), currency: getCurrency(db) }));
  const { currency } = data;

  return (
    <div className="page trips-page">
      <PageHeader title={t('trips.title')}>
        <Button icon={Plus} onClick={() => setStarting(true)}>
          {t('trips.startATrip')}
        </Button>
      </PageHeader>
      <p className="t-meta muted trips-intro">{t('trips.intro')}</p>

      <Card>
        {data.trips.length === 0 ? (
          <p className="empty t-meta">{t('trips.empty')}</p>
        ) : (
          <div className="list">
            {data.trips.map((trip) => {
              const active = trip.endedAt === null;
              const span = formatSpan(trip.startedAt, trip.endedAt ?? toLocalIso(now), locale);
              const entries = t('common.entries', { count: trip.count });
              const label = {
                name: trip.name,
                span,
                amount: `${formatAmount(trip.totalMinor)} ${currency}`,
              };
              return (
                <Link
                  key={trip.id}
                  to={`/trips/${trip.id}`}
                  className="row trip-row"
                  aria-label={t(active ? 'trips.rowLabelActive' : 'trips.rowLabel', label)}
                >
                  <span className={active ? 'icon-tile trip-tile-active' : 'icon-tile'}>
                    <Plane size={18} strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="row-main">
                    <span className="t-row-title">{trip.name}</span>
                    <span className="t-meta muted">
                      {active
                        ? t('trips.rowMetaActive', { start: span.split(' – ')[0]!, entries })
                        : t('trips.rowMeta', { span, entries })}
                    </span>
                  </span>
                  {active ? (
                    <span className="tag t-tag trip-tag-active">{t('trips.active')}</span>
                  ) : null}
                  <span className="row-amount">
                    <span className="t-row-amount">{formatAmount(trip.totalMinor)}</span>{' '}
                    <span className="t-meta muted">{currency}</span>
                  </span>
                  <ChevronRight size={18} className="muted" aria-hidden />
                </Link>
              );
            })}
          </div>
        )}
      </Card>

      {starting ? <TripDialog onClose={() => setStarting(false)} /> : null}
    </div>
  );
}
