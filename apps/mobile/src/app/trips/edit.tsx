// F9 start a trip (or rename one with ?id=). Sheet.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/Button';
import { TextField } from '@/components/FormFields';
import { Sheet } from '@/components/Sheet';
import { getDb } from '@expense-tracker/core/db/client';
import { getActiveTrip, getTrip, renameTrip, startTrip } from '@expense-tracker/core/db/trips';
import { useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/trips');
}

export default function EditTripScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { t } = useI18n();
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
      showToast({ message: t('trips.renamed', { name: name.trim() }) });
    } else {
      const trip = startTrip(db, name);
      close();
      showToast({ message: t('trips.started', { name: trip.name }) });
    }
  };

  return (
    <Sheet title={t(initial.trip ? 'trips.rename' : 'trips.startATrip')} onClose={close}>
      <View style={styles.content}>
        <TextField
          label={t('trips.name')}
          value={name}
          onChangeText={setName}
          placeholder={t('trips.namePlaceholder')}
          autoFocus
          maxLength={40}
        />
        {!initial.trip ? (
          <Text style={styles.hint}>
            {initial.active ? t('trips.hintEnds', { name: initial.active.name }) : t('trips.hint')}
          </Text>
        ) : null}
        <PrimaryButton
          label={t(initial.trip ? 'common.save' : 'trips.start')}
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
