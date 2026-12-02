import { Delete } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type MessageKey, useI18n } from '@expense-tracker/core/i18n';
import type { KeypadKey } from '@expense-tracker/core/lib/keypad';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const ROWS: KeypadKey[][] = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  [',', '0', 'backspace'],
];

const LABELS: Partial<Record<KeypadKey, MessageKey>> = {
  ',': 'shell.decimalComma',
  backspace: 'shell.deleteDigit',
};

/** 3 × 4 amount keypad: 1–9, decimal comma, 0, backspace. */
export function Keypad({ onKey }: { onKey: (key: KeypadKey) => void }) {
  const { t } = useI18n();
  return (
    <View style={styles.grid}>
      {ROWS.map((row, r) => (
        <View key={r} style={styles.row}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={LABELS[key] ? t(LABELS[key]) : key}
              onPress={() => onKey(key)}
              style={({ pressed }) => [styles.key, pressed && styles.pressed]}
            >
              {key === 'backspace' ? (
                <Delete size={26} color={colors.text} strokeWidth={1.5} />
              ) : (
                <Text style={styles.label}>{key}</Text>
              )}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: space.sm },
  row: { flexDirection: 'row', gap: space.sm },
  key: {
    flex: 1,
    height: size.keypadKey,
    borderRadius: radius.button,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.segmentedBg },
  label: { ...type.keypad, color: colors.text },
});
