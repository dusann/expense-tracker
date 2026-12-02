import { X } from 'lucide-react-native';
import { type PropsWithChildren, type ReactNode, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useEnterAnimation } from '@/hooks/useEnterAnimation';
import { useI18n } from '@expense-tracker/core/i18n';
import { colors, motion, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

import { IconButton } from './Button';

type Props = PropsWithChildren<{
  title: string;
  onClose: () => void;
  /** Extra header buttons, left of the close button. */
  headerActions?: ReactNode;
}>;

/** How far below its resting place the sheet starts its slide-in. */
const ENTER_OFFSET = 48;

/**
 * Bottom sheet used by modal routes: scrim, grabber, title row with ×.
 * Closes on scrim tap, × or a downward swipe on the grabber strip.
 */
export function Sheet({ title, onClose, headerActions, children }: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const enter = useEnterAnimation();
  const [dragY] = useState(() => new Animated.Value(0));
  // Swipe down on the header to close. PanResponder is built in and behaves the same on every platform.
  const pan = useMemo(
    () =>
      PanResponder.create({
        // The grabber strip has no buttons, so it can claim every press.
        onStartShouldSetPanResponder: () => true,
        onPanResponderMove: (_e, g) => dragY.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_e, g) => {
          if (g.dy > size.sheetDismissDistance || g.vy > 0.8) onClose();
          else
            Animated.timing(dragY, {
              toValue: 0,
              duration: motion.duration,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: Platform.OS !== 'web',
            }).start();
        },
      }),
    [dragY, onClose],
  );

  const slide = enter.interpolate({ inputRange: [0, 1], outputRange: [ENTER_OFFSET, 0] });

  return (
    <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: enter }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={styles.scrim}
        />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          { marginTop: insets.top + space.xxl, paddingBottom: insets.bottom + space.xxl },
          { opacity: enter, transform: [{ translateY: Animated.add(slide, dragY) }] },
        ]}
      >
        <View style={styles.header}>
          <View
            style={styles.grabberZone}
            accessibilityLabel={t('shell.dragToClose')}
            {...pan.panHandlers}
          >
            <View style={styles.grabber} />
          </View>
          <View style={styles.titleRow}>
            <Text accessibilityRole="header" style={styles.title}>
              {title}
            </Text>
            <View style={styles.actions}>
              {headerActions}
              <IconButton
                icon={X}
                accessibilityLabel={t('common.close')}
                onPress={onClose}
                color={colors.textSecondary}
              />
            </View>
          </View>
        </View>
        {children}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  scrim: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: space.screenX,
    gap: space.xl,
    flexShrink: 1,
  },
  header: { gap: 10 },
  /** 10 above and below the grabber (DESIGN: sheet padding-top 10, then 20 to the title). */
  grabberZone: {
    paddingVertical: 10,
    marginHorizontal: -space.screenX,
    alignItems: 'center',
    userSelect: 'none',
    cursor: 'grab',
  },
  grabber: {
    width: size.grabberWidth,
    height: size.grabberHeight,
    borderRadius: size.grabberHeight / 2,
    backgroundColor: colors.grabber,
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { ...type.sheetTitle, color: colors.text },
  actions: { flexDirection: 'row', alignItems: 'center', marginRight: -space.md },
});
