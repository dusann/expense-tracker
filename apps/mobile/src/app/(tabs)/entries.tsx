// F3 Entries: every expense, newest first, grouped by day with day totals. Filter by group via
// chips (or /entries?group=<id>). Tap a row to edit; swipe left to delete, with Undo.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  type ScrollViewInstance,
  SectionList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryChip } from '@/components/CategoryChip';
import { ExpenseRow } from '@/components/ExpenseRow';
import { SwipeToDelete } from '@/components/SwipeToDelete';
import { getDb } from '@expense-tracker/core/db/client';
import {
  dailyTotals,
  deleteExpense,
  getCurrency,
  listExpenses,
  listGroups,
  restoreExpense,
} from '@expense-tracker/core/db/repository';
import { groupByDay } from '@expense-tracker/core/domain/entries';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { ALL_TIME, formatDayHeader } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

/** Rows loaded per page; more load as the list scrolls (keeps 10,000 entries fast). */
const PAGE_SIZE = 100;

export default function EntriesScreen() {
  const insets = useSafeAreaInsets();
  const { t, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);
  const { group } = useLocalSearchParams<{ group?: string }>();
  const groupId = group || undefined;

  const [limit, setLimit] = useState(PAGE_SIZE);
  const [openId, setOpenId] = useState<string | null>(null);
  // Keep the selected filter chip in view (e.g. when opened filtered from the Dashboard).
  const chipScroll = useRef<ScrollViewInstance>(null);
  const chipX = useRef(new Map<string, number>());
  const revealChip = (id: string | undefined) => {
    const x = id ? chipX.current.get(id) : 0;
    if (x !== undefined)
      chipScroll.current?.scrollTo({ x: Math.max(0, x - space.screenX), animated: true });
  };
  useEffect(() => revealChip(groupId), [groupId]);
  const now = new Date();

  const groups = useDbQuery(listGroups);
  const data = useDbQuery((db) => ({
    // Page by page: one big result would hit web's ~1 MB cap on sync reads.
    rows: Array.from({ length: limit / PAGE_SIZE }, (_, page) =>
      listExpenses(db, ALL_TIME, { groupId, limit: PAGE_SIZE, offset: page * PAGE_SIZE }),
    ).flat(),
    totals: dailyTotals(db, ALL_TIME, { groupId }),
    currency: getCurrency(db),
  }));
  const sections = groupByDay(data.rows, data.totals);
  const groupName = groups.find((g) => g.id === groupId)?.name;

  const selectGroup = (id: string | undefined) => {
    setLimit(PAGE_SIZE);
    setOpenId(null);
    router.setParams({ group: id });
  };

  const remove = (id: string) => {
    deleteExpense(getDb(), id);
    setOpenId(null);
    showToast({
      message: t('entries.deleted'),
      actionLabel: t('common.undo'),
      onAction: () => restoreExpense(getDb(), id),
    });
  };

  const header = (
    <View style={styles.header}>
      <Text accessibilityRole="header" style={styles.title}>
        {t('entries.title')}
      </Text>
      <ScrollView
        ref={chipScroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipScroll}
        contentContainerStyle={styles.chips}
      >
        <CategoryChip
          label={t('common.all')}
          selected={!groupId}
          onPress={() => selectGroup(undefined)}
        />
        {groups.map((g) => (
          <View
            key={g.id}
            onLayout={(e) => {
              chipX.current.set(g.id, e.nativeEvent.layout.x);
              if (g.id === groupId) revealChip(g.id);
            }}
          >
            <CategoryChip
              label={g.name}
              color={g.color}
              selected={g.id === groupId}
              onPress={() => selectGroup(g.id === groupId ? undefined : g.id)}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );

  return (
    <SectionList
      style={styles.root}
      contentContainerStyle={[styles.content, { paddingTop: Math.max(insets.top, space.safeTop) }]}
      sections={sections}
      keyExtractor={(item) => item.id}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={styles.empty}>
          {groupName ? t('entries.emptyGroup', { group: groupName }) : t('entries.empty')}
        </Text>
      }
      renderSectionHeader={({ section }) => {
        const title = formatDayHeader(section.day, now, locale);
        const total = `${formatAmount(section.totalMinor)} ${data.currency}`;
        return (
          <View
            style={styles.dayHeader}
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${title}, ${total}`}
          >
            <Text style={styles.dayLabel}>{title}</Text>
            <Text style={styles.dayTotal}>{total}</Text>
          </View>
        );
      }}
      renderItem={({ item, index, section }) => {
        const first = index === 0;
        const last = index === section.data.length - 1;
        const open = openId === item.id;
        return (
          <SwipeToDelete
            open={open}
            onOpenChange={(next) => setOpenId(next ? item.id : null)}
            onDelete={() => remove(item.id)}
            style={[
              styles.segment,
              first && styles.segmentFirst,
              !first && styles.segmentDivider,
              last && styles.segmentLast,
            ]}
          >
            <ExpenseRow
              expense={item}
              now={now}
              timeOnly
              accessibilityActions={[{ name: 'delete', label: t('common.delete') }]}
              onAccessibilityAction={(e) =>
                e.nativeEvent.actionName === 'delete' && remove(item.id)
              }
              onPress={() =>
                openId
                  ? setOpenId(null)
                  : router.push({ pathname: '/add', params: { id: item.id } })
              }
            />
          </SwipeToDelete>
        );
      }}
      onEndReached={() => data.rows.length === limit && setLimit(limit + PAGE_SIZE)}
      onEndReachedThreshold={0.5}
      onScrollBeginDrag={() => setOpenId(null)}
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: space.screenX, paddingBottom: space.xxl + size.scanButton },
  header: { gap: space.xl },
  title: { ...type.title, color: colors.text },
  chipScroll: { marginRight: -space.screenX },
  chips: { gap: space.sm, paddingRight: space.screenX },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  dayLabel: { ...type.label, color: colors.textSecondary },
  dayTotal: { ...type.labelAmount, color: colors.textSecondary },
  // Each row is one segment of its day's card.
  segment: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  segmentFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
  },
  segmentDivider: { borderTopWidth: 1, borderTopColor: colors.divider },
  segmentLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
  },
  empty: { ...type.meta, color: colors.textSecondary, marginTop: space.xl },
});
