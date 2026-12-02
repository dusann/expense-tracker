import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import {
  ChartNoAxesColumn,
  House,
  List,
  Plus,
  SlidersHorizontal,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { type MessageKey, useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, fonts, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const tabs: Record<string, { label: MessageKey; Icon: LucideIcon }> = {
  index: { label: 'shell.home', Icon: House },
  dashboard: { label: 'shell.dashboard', Icon: ChartNoAxesColumn },
  entries: { label: 'shell.entries', Icon: List },
  settings: { label: 'shell.settings', Icon: SlidersHorizontal },
};

/** How far the Add button rises above the bar. */
const ADD_RISE = space.xl;

/**
 * Bottom tab bar from the design (white, hairline top border, Lucide icons), with the round Add
 * expense button raised in the middle so adding is one tap from every tab. Same on every platform.
 */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const setTabBarHeight = useUiStore((s) => s.setTabBarHeight);
  const { t } = useI18n();
  return (
    <View
      accessibilityRole="tablist"
      // Toasts sit above the raised button too.
      onLayout={(e) => setTabBarHeight(e.nativeEvent.layout.height + ADD_RISE)}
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
        const item = (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={t(tab.label)}
            onPress={onPress}
            style={styles.item}
          >
            <tab.Icon size={size.icon} color={color} strokeWidth={1.5} />
            <Text style={[styles.label, { color }, focused && styles.labelActive]}>
              {t(tab.label)}
            </Text>
          </Pressable>
        );
        // The Add button goes between Dashboard and Entries.
        return index === 1 ? [item, <AddButton key="add" />] : item;
      })}
    </View>
  );
}

function AddButton() {
  const { t } = useI18n();
  return (
    <View style={styles.item}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('shell.addExpense')}
        onPress={() => router.push('/add')}
        style={({ pressed }) => [styles.add, pressed && { backgroundColor: colors.primaryPressed }]}
      >
        <Plus size={size.addIcon} color={colors.onPrimary} strokeWidth={2.25} />
      </Pressable>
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
    flex: 1,
    alignItems: 'center',
    gap: space.xs,
    minHeight: size.touch,
    paddingVertical: 6,
  },
  add: {
    width: size.addButton,
    height: size.addButton,
    marginTop: -ADD_RISE - space.sm,
    borderRadius: radius.pill,
    borderWidth: space.xs,
    borderColor: colors.surface,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { ...type.tab },
  labelActive: { fontFamily: fonts.semibold },
});
