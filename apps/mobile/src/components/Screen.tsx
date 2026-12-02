import { useFocusEffect } from 'expo-router';
import { type PropsWithChildren, type ReactNode, useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

type Props = PropsWithChildren<{
  title?: string;
  /** Space between blocks; DESIGN: 20 (Settings uses 24). */
  gap?: number;
  /** Pushed screens (with a back link) start at 48 instead of 56. */
  pushed?: boolean;
  /** Start just below the status bar (Home, whose first row is small icons). */
  compactTop?: boolean;
  /** Rendered above the title (e.g. a back link). */
  header?: ReactNode;
  /** Pinned below the scrolling content, above the tab bar (e.g. the primary button). */
  footer?: ReactNode;
}>;

/** Scrollable screen body with the design's safe-area top padding and horizontal gutter. */
export function Screen({ title, gap, pushed, compactTop, header, footer, children }: Props) {
  const insets = useSafeAreaInsets();
  const setFooterHeight = useUiStore((s) => s.setFooterHeight);
  const setOverTabs = useUiStore((s) => s.setOverTabs);
  const [footerHeight, setOwnFooterHeight] = useState(0);
  // While this screen is focused, toasts sit above its footer.
  useFocusEffect(
    useCallback(() => {
      setFooterHeight(footerHeight);
      if (pushed) setOverTabs(false);
      return () => {
        setFooterHeight(0);
        if (pushed) setOverTabs(true);
      };
    }, [footerHeight, setFooterHeight, pushed, setOverTabs]),
  );

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: compactTop
              ? Math.max(insets.top + space.xs, space.xl)
              : Math.max(insets.top, pushed ? space.safeTopPushed : space.safeTop),
            // Pushed screens have no tab bar below them, so they clear the home indicator. Tab
            // screens leave room for the floating Scan receipt button.
            paddingBottom: space.xxl + (pushed ? insets.bottom : size.scanButton),
          },
          gap !== undefined && { gap },
        ]}
      >
        {header || title ? (
          <View style={styles.titleBlock}>
            {header}
            {title ? (
              <Text accessibilityRole="header" style={styles.title}>
                {title}
              </Text>
            ) : null}
          </View>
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
  content: { paddingHorizontal: space.screenX, gap: space.xl },
  titleBlock: { gap: space.xs },
  title: { ...type.title, color: colors.text },
  footer: { paddingHorizontal: space.screenX, paddingVertical: space.lg },
});
