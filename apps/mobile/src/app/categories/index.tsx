// F5 Manage categories. Not in the mockups: built from the design system's cards, rows and tags.
// Reorder with up/down buttons (accessible, and the same on web), edit in a sheet.
import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BackLink } from '@/components/BackLink';
import { IconButton, SecondaryButton } from '@/components/Button';
import { Card } from '@/components/Card';
import { GroupDot } from '@/components/GroupDot';
import { Screen } from '@/components/Screen';
import { Tag } from '@/components/Tag';
import { type CategoryNode, categoryTree, moveCategory } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import type { Category } from '@expense-tracker/core/db/schema';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

const edit = (params?: { id?: string; parent?: string }) =>
  router.push(params ? { pathname: '/categories/edit', params } : '/categories/edit');

function MoveButtons({ item, siblings }: { item: Category; siblings: Category[] }) {
  const { t } = useI18n();
  const index = siblings.findIndex((s) => s.id === item.id);
  return (
    <View style={styles.moves}>
      <IconButton
        icon={ChevronUp}
        accessibilityLabel={t('categories.moveUp', { name: item.name })}
        onPress={() => moveCategory(getDb(), item.id, -1)}
        disabled={index <= 0}
        color={colors.textSecondary}
      />
      <IconButton
        icon={ChevronDown}
        accessibilityLabel={t('categories.moveDown', { name: item.name })}
        onPress={() => moveCategory(getDb(), item.id, 1)}
        disabled={index === siblings.length - 1}
        color={colors.textSecondary}
      />
    </View>
  );
}

function GroupCard({ group, groups }: { group: CategoryNode; groups: CategoryNode[] }) {
  const { t } = useI18n();
  const entries = t('common.entries', { count: group.expenseCount });
  return (
    <Card>
      <View style={styles.groupRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t(
            group.archived ? 'categories.groupRowArchived' : 'categories.groupRow',
            { name: group.name, entries },
          )}
          accessibilityHint={t('categories.editHint')}
          onPress={() => edit({ id: group.id })}
          style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}
        >
          <GroupDot color={group.color} />
          <View style={styles.rowText}>
            <Text style={styles.groupName}>{group.name}</Text>
            <Text style={styles.meta}>{entries}</Text>
          </View>
          {group.archived ? <Tag variant="archived" /> : null}
        </Pressable>
        {!group.archived ? <MoveButtons item={group} siblings={groups} /> : null}
      </View>
      {!group.archived ? (
        <>
          {group.subcategories.map((sub) => (
            <View key={sub.id} style={[styles.subRow, styles.divider]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  sub.archived ? t('categories.subRowArchived', { name: sub.name }) : sub.name
                }
                accessibilityHint={t('categories.editSubHint')}
                onPress={() => edit({ id: sub.id })}
                style={({ pressed }) => [styles.subMain, pressed && styles.pressed]}
              >
                <Text style={styles.subName}>{sub.name}</Text>
                {sub.archived ? <Tag variant="archived" /> : null}
              </Pressable>
              <MoveButtons item={sub} siblings={group.subcategories} />
            </View>
          ))}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('categories.addSubcategoryTo', { name: group.name })}
            onPress={() => edit({ parent: group.id })}
            style={({ pressed }) => [styles.addRow, styles.divider, pressed && styles.pressed]}
          >
            <Plus size={18} color={colors.primaryText} strokeWidth={1.75} />
            <Text style={styles.addText}>{t('categories.addSubcategory')}</Text>
          </Pressable>
        </>
      ) : null}
    </Card>
  );
}

export default function CategoriesScreen() {
  const { t } = useI18n();
  const tree = useDbQuery(categoryTree);
  const active = tree.filter((g) => !g.archived);
  const archived = tree.filter((g) => g.archived);

  return (
    <Screen
      pushed
      header={<BackLink label={t('categories.backToSettings')} fallback="/settings" />}
      title={t('categories.title')}
    >
      <Text style={styles.intro}>{t('categories.intro')}</Text>
      {active.map((group) => (
        <Fragment key={group.id}>
          <GroupCard group={group} groups={active} />
        </Fragment>
      ))}
      <SecondaryButton label={t('categories.add')} icon={Plus} onPress={() => edit()} />
      {archived.length > 0 ? (
        <View style={styles.archived}>
          <Text accessibilityRole="header" style={styles.sectionLabel}>
            {t('categories.archived')}
          </Text>
          {archived.map((group) => (
            <Fragment key={group.id}>
              <GroupCard group={group} groups={archived} />
            </Fragment>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { ...type.meta, color: colors.textSecondary },
  groupRow: { flexDirection: 'row', alignItems: 'center', paddingRight: space.sm },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    paddingLeft: space.rowX,
    minHeight: size.buttonPrimary,
  },
  pressed: { backgroundColor: colors.bg },
  rowText: { flex: 1, gap: 2 },
  groupName: { ...type.rowTitleStrong, color: colors.text },
  meta: { ...type.small, color: colors.textSecondary },
  moves: { flexDirection: 'row' },
  divider: { borderTopWidth: 1, borderTopColor: colors.divider },
  subRow: { flexDirection: 'row', alignItems: 'center', paddingRight: space.sm },
  subMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: size.touch,
    paddingLeft: 42,
  },
  subName: { ...type.listItem, color: colors.text, flex: 1 },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: size.touch,
    paddingLeft: 42,
  },
  addText: { ...type.body, color: colors.primaryText },
  archived: { gap: space.sm },
  sectionLabel: { ...type.label, color: colors.textSecondary },
});
