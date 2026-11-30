import { useEffect } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEnterAnimation } from '@/hooks/useEnterAnimation';
import { type Toast, useUiStore } from '@/store/ui';
import { colors, motion, radius, size, space, type } from '@/theme/tokens';

/**
 * Bottom toast above the tab bar (and above a screen's pinned footer), 5 s, one optional action.
 * Mounted once in the root layout.
 */
export function ToastHost() {
  const toast = useUiStore((s) => s.toast);
  const hideToast = useUiStore((s) => s.hideToast);
  const tabBarHeight = useUiStore((s) => s.tabBarHeight);
  const footerHeight = useUiStore((s) => s.footerHeight);
  const overTabs = useUiStore((s) => s.overTabs);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => hideToast(toast.id), motion.toastMs);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  if (!toast) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { bottom: (overTabs ? tabBarHeight : insets.bottom) + footerHeight + space.md },
      ]}
    >
      <ToastView key={toast.id} toast={toast} onDone={() => hideToast(toast.id)} />
    </View>
  );
}

function ToastView({ toast, onDone }: { toast: Toast; onDone: () => void }) {
  const enter = useEnterAnimation();
  const rise = enter.interpolate({ inputRange: [0, 1], outputRange: [space.lg, 0] });
  return (
    <Animated.View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.toast, { opacity: enter, transform: [{ translateY: rise }] }]}
    >
      <Text style={styles.message}>{toast.message}</Text>
      {toast.actionLabel && toast.onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            toast.onAction?.();
            onDone();
          }}
          style={styles.action}
        >
          <Text style={styles.actionText}>{toast.actionLabel}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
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
