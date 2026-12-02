import { Check } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

import { GroupDot } from './GroupDot';
import { Sheet } from './Sheet';

export type Option<T> = {
  value: T;
  label: string;
  /** Optional colour dot (null = Uncategorized outline). */
  color?: string | null;
  description?: string;
};

type Props<T> = {
  visible: boolean;
  title: string;
  options: Option<T>[];
  value: T;
  onSelect: (value: T) => void;
  onClose: () => void;
};

/** A sheet listing options with a check on the selected one; picking one closes it. */
export function OptionSheet<T>({ visible, title, options, value, onSelect, onClose }: Props<T>) {
  const { height } = useWindowDimensions();
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Sheet title={title} onClose={onClose}>
        <ScrollView style={{ maxHeight: height * 0.6 }} accessibilityRole="radiogroup">
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={String(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                accessibilityLabel={
                  option.description ? `${option.label}, ${option.description}` : option.label
                }
                onPress={() => {
                  onSelect(option.value);
                  onClose();
                }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                {option.color !== undefined ? <GroupDot color={option.color} /> : null}
                <Text style={styles.label}>{option.label}</Text>
                {option.description ? (
                  <Text style={styles.description}>{option.description}</Text>
                ) : null}
                {selected ? (
                  <Check size={size.icon} color={colors.primaryText} strokeWidth={1.5} />
                ) : null}
              </Pressable>
            );
          })}
        </ScrollView>
      </Sheet>
    </Modal>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: size.buttonPrimary,
  },
  pressed: { backgroundColor: colors.bg },
  label: { ...type.rowTitle, color: colors.text, flex: 1 },
  description: { ...type.meta, color: colors.textSecondary },
});
