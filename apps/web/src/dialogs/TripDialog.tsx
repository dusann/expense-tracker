// F9 start a trip (ends the active one), or rename one with an id. Same copy as the mobile sheet.
import { getDb } from '@expense-tracker/core/db/client';
import { getActiveTrip, getTrip, renameTrip, startTrip } from '@expense-tracker/core/db/trips';
import { useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { TextField } from '@/components/Fields';

const MAX_NAME = 40;

export function TripDialog({ id, onClose }: { id?: string; onClose: () => void }) {
  const { t } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  // Read once when the dialog opens.
  const [initial] = useState(() => {
    const db = getDb();
    return { trip: id ? getTrip(db, id) : undefined, active: getActiveTrip(db) };
  });
  const [name, setName] = useState(initial.trip?.name ?? '');
  const valid = name.trim().length > 0;

  const save = () => {
    const db = getDb();
    if (initial.trip) {
      renameTrip(db, initial.trip.id, name);
      onClose();
      showToast({ message: t('trips.renamed', { name: name.trim() }) });
    } else {
      const trip = startTrip(db, name);
      onClose();
      showToast({ message: t('trips.started', { name: trip.name }) });
    }
  };

  return (
    <Dialog title={t(initial.trip ? 'trips.rename' : 'trips.startATrip')} onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) save();
        }}
      >
        <TextField
          label={t('trips.name')}
          value={name}
          onChange={setName}
          placeholder={t('trips.namePlaceholder')}
          maxLength={MAX_NAME}
          autoComplete="off"
          autoFocus
        />
        {!initial.trip ? (
          <p className="t-meta muted">
            {initial.active ? t('trips.hintEnds', { name: initial.active.name }) : t('trips.hint')}
          </p>
        ) : null}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={!valid}>
            {t(initial.trip ? 'common.save' : 'trips.start')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
