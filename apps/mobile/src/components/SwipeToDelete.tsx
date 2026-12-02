import { Trash } from 'lucide-react-native';
import { type PropsWithChildren, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, motion, size, space, type } from '@expense-tracker/core/theme/tokens';

type Props = PropsWithChildren<{
  /** Controlled: only one row is open at a time (the list owns the state). */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: () => void;
  style?: StyleProp<ViewStyle>;
}>;

const WIDTH = size.swipeAction;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/**
 * Swipe a row left to reveal Delete (F3). Built on PanResponder so it behaves the same on
 * iOS, Android and web. The child must have its own opaque background.
 */
export function SwipeToDelete({ open, onOpenChange, onDelete, style, children }: Props) {
  const { t } = useI18n();
  const [x] = useState(() => new Animated.Value(0));

  const settle = (to: number) =>
    Animated.timing(x, {
      toValue: to,
      duration: motion.duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();

  useEffect(() => {
    Animated.timing(x, {
      toValue: open ? -WIDTH : 0,
      duration: motion.duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [open, x]);

  const pan = useMemo(() => {
    const base = open ? -WIDTH : 0;
    return PanResponder.create({
      // Capture horizontal drags before the row's own press handling; vertical ones scroll the list.
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_e, g) => x.setValue(Math.min(0, Math.max(-WIDTH * 1.25, base + g.dx))),
      onPanResponderRelease: (_e, g) => {
        const shouldOpen = base + g.dx < -WIDTH / 2 || g.vx < -0.5;
        if (shouldOpen === open) settle(base);
        else onOpenChange(shouldOpen);
      },
      onPanResponderTerminate: () => settle(base),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settle only uses x
  }, [open, onOpenChange, x]);

  return (
    <View style={[styles.wrap, style]}>
      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={t('common.delete')}
        aria-hidden={!open}
        accessibilityElementsHidden={!open}
        importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
        focusable={open}
        onPress={onDelete}
        // Invisible at rest so no dark edge shows around a closed row.
        style={[
          styles.action,
          {
            opacity: x.interpolate({
              inputRange: [-8, 0],
              outputRange: [1, 0],
              extrapolate: 'clamp',
            }),
          },
        ]}
      >
        <Trash size={20} color={colors.onDestructive} strokeWidth={1.5} />
        <Text style={styles.actionText}>{t('common.delete')}</Text>
      </AnimatedPressable>
      <Animated.View style={{ transform: [{ translateX: x }] }} {...pan.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden' },
  action: {
    backgroundColor: colors.destructiveBg,
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  actionText: { ...type.actionLabel, color: colors.onDestructive },
});
