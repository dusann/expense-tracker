// Web: an invisible <input type="datetime-local"> over the field opens the browser's picker.
import type { ChangeEvent, MouseEvent } from 'react';
import { Text, View } from 'react-native';

import { toLocalIso } from '@/lib/dates';

import { DateFieldFace, type DateFieldProps, dateFieldStyles } from './DateField.shared';

const overlay = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
  opacity: 0,
  cursor: 'pointer',
  border: 0,
  padding: 0,
} as const;

export function DateField({ value, onChange, now }: DateFieldProps) {
  return (
    <View style={dateFieldStyles.wrap}>
      <Text style={dateFieldStyles.label}>Date</Text>
      <View>
        <DateFieldFace value={value} now={now} />
        <input
          type="datetime-local"
          aria-label="Change date"
          value={value.slice(0, 16)}
          max={toLocalIso(now).slice(0, 16)}
          onClick={(e: MouseEvent<HTMLInputElement>) => e.currentTarget.showPicker?.()}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.value) onChange(`${e.target.value}:00`);
          }}
          style={overlay}
        />
      </View>
    </View>
  );
}
