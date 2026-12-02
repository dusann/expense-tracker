import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, type } from '@expense-tracker/core/theme/tokens';

import { IconButton } from './Button';

type Props = {
  label: string;
  onPrevious: () => void;
  onNext: () => void;
  /** Disabled for the running month. */
  nextDisabled: boolean;
};

/** ‹ November 2026 › */
export function MonthSwitcher({ label, onPrevious, onNext, nextDisabled }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.row}>
      <IconButton
        icon={ChevronLeft}
        accessibilityLabel={t('common.previousMonth')}
        onPress={onPrevious}
      />
      <Text accessibilityRole="header" style={styles.label}>
        {label}
      </Text>
      <IconButton
        icon={ChevronRight}
        accessibilityLabel={t('common.nextMonth')}
        onPress={onNext}
        disabled={nextDisabled}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  label: { ...type.rowTitle, color: colors.text },
});
