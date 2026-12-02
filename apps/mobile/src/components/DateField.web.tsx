// Web: an invisible <input type="datetime-local"> (or "date") over the field opens the browser's picker.
import type { ChangeEvent, MouseEvent } from 'react';
import { Text, View } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { toLocalIso } from '@expense-tracker/core/lib/dates';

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

export function DateField({
  value,
  onChange,
  now,
  mode = 'datetime',
  label: givenLabel,
}: DateFieldProps) {
  const { t } = useI18n();
  const label = givenLabel ?? t('common.date');
  const dateOnly = mode === 'date';
  const width = dateOnly ? 10 : 16;
  return (
    <View style={dateFieldStyles.wrap}>
      <Text style={dateFieldStyles.label}>{label}</Text>
      <View>
        <DateFieldFace value={value} now={now} mode={mode} />
        <input
          type={dateOnly ? 'date' : 'datetime-local'}
          aria-label={t('shell.fieldChange', { label })}
          value={value.slice(0, width)}
          max={toLocalIso(now).slice(0, width)}
          onClick={(e: MouseEvent<HTMLInputElement>) => e.currentTarget.showPicker?.()}
          onChange={(e: ChangeEvent<HTMLInputElement>) => {
            if (e.target.value)
              onChange(dateOnly ? `${e.target.value}T00:00:00` : `${e.target.value}:00`);
          }}
          style={overlay}
        />
      </View>
    </View>
  );
}
