// F12: the floating Scan receipt button, bottom right just above the tab bar. The round + in the
// tab bar stays the main way to add; this one opens the camera.
import { router } from 'expo-router';
import { Camera } from 'lucide-react-native';
import { Platform, Pressable, StyleSheet } from 'react-native';

import { useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, radius, shadow, size, space } from '@expense-tracker/core/theme/tokens';

export function ScanButton() {
  const { t } = useI18n();
  const tabBarHeight = useUiStore((s) => s.tabBarHeight);
  // The Expo web build is only a dev preview of the phone UI; the web app has its own scanner.
  if (Platform.OS === 'web') return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('receipts.scan')}
      onPress={() => router.push('/scan')}
      style={({ pressed }) => [
        styles.button,
        { bottom: tabBarHeight + space.md },
        pressed && { backgroundColor: colors.selectedTint },
      ]}
    >
      <Camera size={size.icon} color={colors.primary} strokeWidth={2} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: space.screenX,
    width: size.scanButton,
    height: size.scanButton,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.floating,
  },
});
