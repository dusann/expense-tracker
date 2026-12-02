// Android: the system date dialog, then the time dialog.
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, Text, View } from 'react-native';

import { parseLocalIso, toLocalIso } from '@expense-tracker/core/lib/dates';

import { DateFieldFace, type DateFieldProps, dateFieldStyles } from './DateField.shared';

export function DateField({
  value,
  onChange,
  now,
  mode = 'datetime',
  label = 'Date',
}: DateFieldProps) {
  const pick = () => {
    const current = parseLocalIso(value);
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      maximumDate: now,
      onChange: (dateEvent, date) => {
        if (dateEvent.type !== 'set' || !date) return;
        if (mode === 'date') {
          onChange(toLocalIso(new Date(date.getFullYear(), date.getMonth(), date.getDate())));
          return;
        }
        DateTimePickerAndroid.open({
          value: current,
          mode: 'time',
          is24Hour: true,
          onChange: (timeEvent, time) => {
            if (timeEvent.type !== 'set' || !time) return;
            const picked = new Date(date);
            picked.setHours(time.getHours(), time.getMinutes(), 0, 0);
            onChange(toLocalIso(picked));
          },
        });
      },
    });
  };

  return (
    <View style={dateFieldStyles.wrap}>
      <Text style={dateFieldStyles.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}, change`} onPress={pick}>
        <DateFieldFace value={value} now={now} mode={mode} />
      </Pressable>
    </View>
  );
}
