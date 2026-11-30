// Android: the system date dialog, then the time dialog.
import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Pressable, Text, View } from 'react-native';

import { parseLocalIso, toLocalIso } from '@/lib/dates';

import { DateFieldFace, type DateFieldProps, dateFieldStyles } from './DateField.shared';

export function DateField({ value, onChange, now }: DateFieldProps) {
  const pick = () => {
    const current = parseLocalIso(value);
    DateTimePickerAndroid.open({
      value: current,
      mode: 'date',
      maximumDate: now,
      onChange: (dateEvent, date) => {
        if (dateEvent.type !== 'set' || !date) return;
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
      <Text style={dateFieldStyles.label}>Date</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Change date" onPress={pick}>
        <DateFieldFace value={value} now={now} />
      </Pressable>
    </View>
  );
}
