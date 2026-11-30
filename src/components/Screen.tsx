import { useFocusEffect } from 'expo-router';
import { type PropsWithChildren, type ReactNode, useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore } from '@/store/ui';
import { colors, space, type } from '@/theme/tokens';

type Props = PropsWithChildren<{
  title?: string;
  /** Pinned below the scrolling content, above the tab bar (e.g. the primary button). */
  footer?: ReactNode;
}>;

/** Scrollable screen body with the design's safe-area top padding and horizontal gutter. */
export function Screen({ title, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  const setFooterHeight = useUiStore((s) => s.setFooterHeight);
  const [footerHeight, setOwnFooterHeight] = useState(0);
  // While this screen is focused, toasts sit above its footer.
  useFocusEffect(
    useCallback(() => {
      setFooterHeight(footerHeight);
      return () => setFooterHeight(0);
    }, [footerHeight, setFooterHeight]),
  );

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, space.safeTop) },
        ]}
      >
        {title ? (
          <Text accessibilityRole="header" style={styles.title}>
            {title}
          </Text>
        ) : null}
        {children}
      </ScrollView>
      {footer ? (
        <View
          style={styles.footer}
          onLayout={(e) => setOwnFooterHeight(e.nativeEvent.layout.height)}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.screenX, paddingBottom: space.xxl, gap: space.xl },
  title: { ...type.title, color: colors.text },
  footer: { paddingHorizontal: space.screenX, paddingVertical: space.lg },
});
