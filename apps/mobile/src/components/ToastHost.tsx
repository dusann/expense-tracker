import { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { type Toast, useUiStore } from '@expense-tracker/core/store/ui';
import { colors, motion, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const animate = (value: Animated.Value, toValue: number, done?: () => void) =>
  Animated.timing(value, {
    toValue,
    duration: motion.duration,
    easing: Easing.out(Easing.cubic),
    useNativeDriver: Platform.OS !== 'web',
  }).start(({ finished }) => finished && done?.());

/**
 * Bottom toast above the tab bar (and above a screen's pinned footer), 5 s, one optional action.
 * Fades in and out. Mounted once in the root layout.
 */
export function ToastHost() {
  const toast = useUiStore((s) => s.toast);
  const hideToast = useUiStore((s) => s.hideToast);
  const tabBarHeight = useUiStore((s) => s.tabBarHeight);
  const footerHeight = useUiStore((s) => s.footerHeight);
  const overTabs = useUiStore((s) => s.overTabs);
  const insets = useSafeAreaInsets();
  const [progress] = useState(() => new Animated.Value(0));
  // The toast on screen: it stays while fading out after the store clears it.
  const [shown, setShown] = useState<Toast | null>(toast);
  if (toast && toast !== shown) setShown(toast);

  useEffect(() => {
    if (toast) {
      progress.setValue(0);
      animate(progress, 1);
      const timer = setTimeout(() => hideToast(toast.id), motion.toastMs);
      return () => clearTimeout(timer);
    }
    animate(progress, 0, () => setShown(null));
  }, [toast, hideToast, progress]);

  if (!shown) return null;
  const rise = progress.interpolate({ inputRange: [0, 1], outputRange: [space.lg, 0] });

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { bottom: (overTabs ? tabBarHeight : insets.bottom) + footerHeight + space.md },
      ]}
    >
      <Animated.View
        key={shown.id}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        pointerEvents={toast ? 'auto' : 'none'}
        style={[styles.toast, { opacity: progress, transform: [{ translateY: rise }] }]}
      >
        <Text style={styles.message}>{shown.message}</Text>
        {shown.actionLabel && shown.onAction ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              shown.onAction?.();
              hideToast(shown.id);
            }}
            style={styles.action}
          >
            <Text style={styles.actionText}>{shown.actionLabel}</Text>
          </Pressable>
        ) : null}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: space.screenX, right: space.screenX },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.md,
    minHeight: size.touch + space.sm,
    paddingLeft: space.lg,
    paddingRight: space.xs,
    borderRadius: radius.card,
    backgroundColor: colors.toastBg,
  },
  message: { ...type.body, color: colors.toastText, flexShrink: 1 },
  action: {
    minHeight: size.touch,
    minWidth: size.touch,
    paddingHorizontal: space.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    ...type.body,
    fontFamily: type.rowTitleStrong.fontFamily,
    color: colors.toastAction,
  },
});
