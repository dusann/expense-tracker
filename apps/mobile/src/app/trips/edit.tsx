// F9 start a trip (or rename one with ?id=). Sheet.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/Button';
import { TextField } from '@/components/FormFields';
import { Sheet } from '@/components/Sheet';
import { getDb } from '@expense-tracker/core/db/client';
import { getActiveTrip, getTrip, renameTrip, startTrip } from '@expense-tracker/core/db/trips';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/trips');
}

export default function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const showToast = useUiStore((s) => s.showToast);
  const [initial] = useState(() => {
    const db = getDb();
    return { trip: id ? getTrip(db, id) : undefined, active: getActiveTrip(db) };
  });
  const [name, setName] = useState(initial.trip?.name ?? '');

  const save = () => {
    const db = getDb();
    if (initial.trip) {
      renameTrip(db, initial.trip.id, name);
      close();
      showToast({ message: `Renamed to ${name.trim()}` });
    } else {
      const trip = startTrip(db, name);
      close();
      showToast({ message: `${trip.name} started — new expenses are added to it` });
    }
  };

  return (
    <Sheet title={initial.trip ? 'Rename trip' : 'Start a trip'} onClose={close}>
      <View style={styles.content}>
        <TextField
          label="Name"
          value={name}
          onChangeText={setName}
          placeholder="e.g. Greece 2026"
          autoFocus
          maxLength={40}
        />
        {!initial.trip ? (
          <Text style={styles.hint}>
            {initial.active ? `This ends ${initial.active.name}. ` : ''}
            While the trip is on, new expenses are tagged with it. They still count in the month as
            usual, and the trip gets its own summary.
          </Text>
        ) : null}
        <PrimaryButton
          label={initial.trip ? 'Save' : 'Start trip'}
          onPress={save}
          disabled={!name.trim()}
        />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.xl },
  hint: { ...type.meta, color: colors.textSecondary },
});
