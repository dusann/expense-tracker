// A small dark bubble under its trigger with the full text. Tap shows it (hides after a few
// seconds); on web, hovering shows it too. Screen readers get the full text as the trigger's label.
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, motion, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), motion.toastMs);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <View style={styles.wrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={text}
        onPress={() => setOpen(true)}
        onHoverIn={() => setOpen(true)}
        onHoverOut={() => setOpen(false)}
        hitSlop={space.xs}
      >
        {children}
      </Pressable>
      {open ? (
        <View style={styles.bubble} pointerEvents="none" accessibilityElementsHidden>
          <Text style={styles.text}>{text}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  bubble: {
    position: 'absolute',
    top: '100%',
    marginTop: space.xs,
    width: size.tooltip,
    zIndex: 10,
    elevation: 6,
    paddingVertical: space.sm,
    paddingHorizontal: space.md,
    borderRadius: radius.segmentItem,
    backgroundColor: colors.toastBg,
  },
  text: { ...type.meta, color: colors.toastText, textAlign: 'center' },
});
