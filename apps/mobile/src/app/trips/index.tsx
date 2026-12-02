// F9 Trips list (pushed from Settings).
import { router } from 'expo-router';
import { Plane, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { PrimaryButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { Screen } from '@/components/Screen';
import { getCurrency } from '@expense-tracker/core/db/repository';
import { listTrips } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatSpan, toLocalIso } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

export default function TripsScreen() {
  const { t, locale } = useI18n();
  const now = new Date();
  const data = useDbQuery((db) => ({ trips: listTrips(db), currency: getCurrency(db) }));

  return (
    <Screen
      pushed
      header={<BackLink label={t('settings.title')} fallback="/settings" />}
      title={t('trips.title')}
    >
      <Text style={styles.intro}>{t('trips.intro')}</Text>
      <PrimaryButton
        label={t('trips.startATrip')}
        icon={Plus}
        onPress={() => router.push('/trips/edit')}
      />
      {data.trips.length > 0 ? (
        <Card>
          {data.trips.map((trip, i) => {
            const active = trip.endedAt === null;
            const span = formatSpan(trip.startedAt, trip.endedAt ?? toLocalIso(now), locale);
            const entries = t('common.entries', { count: trip.count });
            const label = {
              name: trip.name,
              span,
              amount: `${formatAmount(trip.totalMinor)} ${data.currency}`,
            };
            return (
              <Pressable
                key={trip.id}
                accessibilityRole="button"
                accessibilityLabel={t(active ? 'trips.rowLabelActive' : 'trips.rowLabel', label)}
                onPress={() => router.push({ pathname: '/trips/[id]', params: { id: trip.id } })}
                style={({ pressed }) => [
                  styles.row,
                  i > 0 && styles.divider,
                  pressed && { backgroundColor: colors.bg },
                ]}
              >
                <Plane
                  size={size.icon}
                  color={active ? colors.primaryText : colors.textSecondary}
                  strokeWidth={1.5}
                />
                <View style={styles.text}>
                  <Text style={styles.name}>{trip.name}</Text>
                  <Text style={styles.meta}>
                    {active
                      ? t('trips.rowMetaActive', { start: span.split(' – ')[0]!, entries })
                      : t('trips.rowMeta', { span, entries })}
                  </Text>
                </View>
                <Text style={styles.amount}>{formatAmount(trip.totalMinor)}</Text>
              </Pressable>
            );
          })}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { ...type.meta, color: colors.textSecondary },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: space.rowX,
    backgroundColor: colors.surface,
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  text: { flex: 1, gap: 2 },
  name: { ...type.rowTitle, color: colors.text },
  meta: { ...type.meta, color: colors.textSecondary },
  amount: { ...type.rowAmount, color: colors.text },
});
