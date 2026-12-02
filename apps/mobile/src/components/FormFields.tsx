import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { formatKeypadInput } from '@expense-tracker/core/lib/keypad';
import { parseAmountInput } from '@expense-tracker/core/lib/money';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

/** Small label above a field ("Name", "Category"). */
export function FieldLabel({ children }: { children: string }) {
  return <Text style={styles.label}>{children}</Text>;
}

type TextFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  maxLength?: number;
};

/** 48-high text input; the border turns accent green while focused. */
export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  autoFocus,
  maxLength,
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.field}>
      <FieldLabel>{label}</FieldLabel>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textDisabled}
        autoFocus={autoFocus}
        maxLength={maxLength}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.input, noWebOutline, focused && styles.focused]}
      />
    </View>
  );
}

type AmountFieldProps = {
  /** Keypad-style input: digits and an optional decimal comma ('1200', '1200,5'). */
  value: string;
  onChange: (value: string) => void;
  currency: string;
  accessibilityLabel: string;
};

/**
 * Amount with the system decimal keyboard. Raw while typing ('1200'), formatted otherwise
 * ('1.200'). A '.' typed on keyboards that show one is taken as the decimal comma.
 */
export function AmountField({ value, onChange, currency, accessibilityLabel }: AmountFieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.amountBox, focused && styles.focused]}>
      <TextInput
        accessibilityLabel={accessibilityLabel}
        value={focused ? value : value && formatKeypadInput(value)}
        onChangeText={(text) => {
          const next = text.replace(/\./g, ',');
          if (next === '' || parseAmountInput(next) !== null) onChange(next);
        }}
        keyboardType="decimal-pad"
        placeholder="0"
        placeholderTextColor={colors.textDisabled}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={[styles.amountInput, noWebOutline]}
      />
      <Text style={styles.currency}>{currency}</Text>
    </View>
  );
}

type CheckRowProps = {
  title: string;
  subtitle?: string;
  value: boolean;
  onChange: (value: boolean) => void;
};

/** Tinted row with a checkbox on the right, announced as a switch (09-add-recurring.png). */
export function CheckRow({ title, subtitle, value, onChange }: CheckRowProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      onPress={() => onChange(!value)}
      style={styles.checkRow}
    >
      <View style={styles.checkText}>
        <Text style={styles.checkTitle}>{title}</Text>
        {subtitle ? <Text style={styles.checkSubtitle}>{subtitle}</Text> : null}
      </View>
      <View style={[styles.box, value && styles.boxOn]}>
        {value ? <Check size={16} color={colors.onPrimary} strokeWidth={2.5} /> : null}
      </View>
    </Pressable>
  );
}

/** Web: these fields draw their own focus border, so drop the browser's focus ring. */
const noWebOutline = Platform.OS === 'web' ? { outlineWidth: 0 } : null;

const styles = StyleSheet.create({
  label: { ...type.fieldLabel, color: colors.textSecondary },
  field: { gap: 6 },
  input: {
    ...type.fieldInput,
    height: size.field,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  focused: { borderWidth: 1.5, borderColor: colors.accent },
  amountBox: {
    height: size.field,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  amountInput: { ...type.fieldAmount, color: colors.text, flex: 1, height: '100%' },
  currency: { ...type.body, color: colors.textSecondary },
  checkRow: {
    minHeight: 52,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.card,
    backgroundColor: colors.bg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  checkText: { flex: 1, gap: 2 },
  checkTitle: { ...type.rowTitle, color: colors.text },
  checkSubtitle: { ...type.small, color: colors.textSecondary },
  box: {
    width: size.checkbox,
    height: size.checkbox,
    borderRadius: radius.input,
    borderWidth: 1.5,
    borderColor: colors.textSecondary,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
});
