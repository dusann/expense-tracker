// F9 start a trip (ends the active one), or rename one with an id. Same copy as the mobile sheet.
import { getDb } from '@expense-tracker/core/db/client';
import { getActiveTrip, getTrip, renameTrip, startTrip } from '@expense-tracker/core/db/trips';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { TextField } from '@/components/Fields';

const MAX_NAME = 40;

export function TripDialog({ id, onClose }: { id?: string; onClose: () => void }) {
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
      showToast({ message: `Renamed to ${name.trim()}` });
    } else {
      const trip = startTrip(db, name);
      onClose();
      showToast({ message: `${trip.name} started — new expenses are added to it` });
    }
  };

  return (
    <Dialog title={initial.trip ? 'Rename trip' : 'Start a trip'} onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) save();
        }}
      >
        <TextField
          label="Name"
          value={name}
          onChange={setName}
          placeholder="e.g. Greece 2026"
          maxLength={MAX_NAME}
          autoComplete="off"
          autoFocus
        />
        {!initial.trip ? (
          <p className="t-meta muted">
            {initial.active ? `This ends ${initial.active.name}. ` : ''}
            While the trip is on, new expenses are tagged with it. They still count in the month as
            usual, and the trip gets its own summary.
          </p>
        ) : null}
        <div className="dialog-actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid}>
            {initial.trip ? 'Save' : 'Start trip'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
