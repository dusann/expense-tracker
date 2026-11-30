import type { BottomTabBarProps } from 'expo-router/js-tabs';
import {
  ChartNoAxesColumn,
  House,
  List,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useUiStore } from '@/store/ui';
import { colors, fonts, size, space, type } from '@/theme/tokens';

const tabs: Record<string, { label: string; Icon: LucideIcon }> = {
  index: { label: 'Home', Icon: House },
  dashboard: { label: 'Dashboard', Icon: ChartNoAxesColumn },
  entries: { label: 'Entries', Icon: List },
  settings: { label: 'Settings', Icon: SlidersHorizontal },
};

/** Bottom tab bar from the design (white, hairline top border, Lucide icons). Same on every platform. */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const setTabBarHeight = useUiStore((s) => s.setTabBarHeight);
  return (
    <View
      accessibilityRole="tablist"
      onLayout={(e) => setTabBarHeight(e.nativeEvent.layout.height)}
      style={[styles.bar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}
    >
      {state.routes.map((route, index) => {
        const tab = tabs[route.name];
        if (!tab) return null;
        const focused = state.index === index;
        const color = focused ? colors.primaryText : colors.textSecondary;
        const onPress = () => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={onPress}
            style={styles.item}
          >
            <tab.Icon size={size.icon} color={color} strokeWidth={1.5} />
            <Text style={[styles.label, { color }, focused && styles.labelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: space.sm,
    paddingHorizontal: space.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  item: {
    alignItems: 'center',
    gap: space.xs,
    minWidth: 72,
    minHeight: size.touch,
    paddingVertical: 6,
  },
  label: { ...type.tab },
  labelActive: { fontFamily: fonts.semibold },
});
