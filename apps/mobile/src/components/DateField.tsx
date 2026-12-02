// iOS (and default): the field opens a modal with the native date-time spinner.
import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { parseLocalIso, toLocalIso } from '@expense-tracker/core/lib/dates';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

import { DateFieldFace, type DateFieldProps, dateFieldStyles } from './DateField.shared';

export function DateField({
  value,
  onChange,
  now,
  mode = 'datetime',
  label = 'Date',
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  return (
    <View style={dateFieldStyles.wrap}>
      <Text style={dateFieldStyles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, change`}
        onPress={() => setOpen(true)}
      >
        <DateFieldFace value={value} now={now} mode={mode} />
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={styles.scrim}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          {/* Swallows taps so they don't reach the scrim; not a control itself. */}
          <Pressable style={styles.panel} accessible={false}>
            <DateTimePicker
              value={parseLocalIso(value)}
              mode={mode}
              display="spinner"
              maximumDate={now}
              onChange={(_event, date) => {
                if (!date) return;
                if (mode === 'date') date.setHours(0, 0, 0, 0);
                onChange(toLocalIso(date));
              }}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setOpen(false)}
              style={styles.done}
            >
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.overlay },
  panel: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.xxl,
  },
  done: { height: size.touch, alignItems: 'center', justifyContent: 'center' },
  doneText: { ...type.button, color: colors.primaryText },
});
