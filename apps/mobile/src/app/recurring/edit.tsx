// F8 New / edit recurring expense (09-add-recurring.png). Edit mode (?id=) adds Pause and Delete,
// which the mockups don't show: Pause as a check row, Delete as a header icon with Undo.
import { router, useLocalSearchParams } from 'expo-router';
import { Trash } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { IconButton, PrimaryButton } from '@/components/Button';
import { CategoryChip } from '@/components/CategoryChip';
import { AmountField, CheckRow, FieldLabel, TextField } from '@/components/FormFields';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Sheet } from '@/components/Sheet';
import { getDb } from '@expense-tracker/core/db/client';
import {
  addRecurring,
  deleteRecurring,
  getRecurring,
  recurringOverview,
  restoreRecurring,
  updateRecurring,
} from '@expense-tracker/core/db/recurring';
import {
  getCurrency,
  getMonthStartDay,
  listCategories,
  listGroups,
} from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useI18n } from '@expense-tracker/core/i18n';
import {
  formatDayMonth,
  formatMonthName,
  periodKeyFor,
  periodRange,
  shiftPeriod,
} from '@expense-tracker/core/lib/dates';
import { inputFromMinor } from '@expense-tracker/core/lib/keypad';
import { parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, space, type } from '@expense-tracker/core/theme/tokens';

type AmountKind = 'fixed' | 'varies';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/recurring');
}

/** The group most template items use (normally Recurring Expenses) — the default for new items. */
function defaultGroupId(): string | undefined {
  const db = getDb();
  const counts = new Map<string, number>();
  for (const c of recurringOverview(db).categories) {
    for (const item of c.items) counts.set(item.groupId, (counts.get(item.groupId) ?? 0) + 1);
  }
  const [top] = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  return top?.[0] ?? listGroups(db)[0]?.id;
}

export default function EditRecurringScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const showToast = useUiStore((s) => s.showToast);
  const { t, locale } = useI18n();

  // Read once when the sheet opens.
  const [initial] = useState(() => {
    const db = getDb();
    const item = id ? getRecurring(db, id) : undefined;
    const category = item
      ? listCategories(db, { includeArchived: true }).find((c) => c.id === item.categoryId)
      : undefined;
    const monthStartDay = getMonthStartDay(db);
    const current = periodKeyFor(new Date(), monthStartDay);
    return {
      item,
      groupId: category ? (category.parentId ?? category.id) : defaultGroupId(),
      categoryId: item?.categoryId,
      currency: getCurrency(db),
      current,
      nextStart: periodRange(shiftPeriod(current, 1), monthStartDay).start,
    };
  });
  const { item, currency } = initial;
  const categories = useDbQuery((db) => listCategories(db));

  const [name, setName] = useState(item?.name ?? '');
  const [kind, setKind] = useState<AmountKind>(
    item && item.defaultAmountMinor === null ? 'varies' : 'fixed',
  );
  const [amount, setAmount] = useState(
    item?.defaultAmountMinor ? inputFromMinor(item.defaultAmountMinor) : '',
  );
  const [groupId, setGroupId] = useState(initial.groupId);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [alsoNow, setAlsoNow] = useState(false);
  const [paused, setPaused] = useState(item ? !item.active : false);

  const groups = categories.filter((c) => c.parentId === null);
  const subcategories = categories.filter((c) => c.parentId === groupId);
  // A group without subcategories is itself the category.
  const effectiveCategoryId =
    subcategories.length === 0
      ? groupId
      : subcategories.some((c) => c.id === categoryId)
        ? categoryId
        : subcategories[0]?.id;

  const amountMinor = kind === 'varies' ? null : parseAmountInput(amount);
  const canSave =
    name.trim().length > 0 &&
    effectiveCategoryId !== undefined &&
    (kind === 'varies' || amountMinor !== null);

  const save = () => {
    if (!canSave || !effectiveCategoryId) return;
    const db = getDb();
    const input = { name, defaultAmountMinor: amountMinor, categoryId: effectiveCategoryId };
    if (item) {
      updateRecurring(db, item.id, { ...input, active: !paused });
      close();
      showToast({ message: t('recurring.saved', { name: name.trim() }) });
    } else {
      addRecurring(db, input, { alsoCurrentPeriod: alsoNow });
      close();
      showToast({ message: t('recurring.added', { name: name.trim() }) });
    }
  };

  const remove = () => {
    if (!item) return;
    const deleted = deleteRecurring(getDb(), item.id);
    close();
    showToast({
      message: t('recurring.deleted', { name: item.name }),
      actionLabel: t('common.undo'),
      onAction: () => restoreRecurring(getDb(), deleted),
    });
  };

  return (
    <Sheet
      title={item ? t('recurring.editTitle') : t('recurring.newTitle')}
      onClose={close}
      headerActions={
        item ? (
          <IconButton
            icon={Trash}
            accessibilityLabel={t('recurring.delete')}
            onPress={remove}
            color={colors.textSecondary}
          />
        ) : null
      }
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextField
          label={t('recurring.name')}
          value={name}
          onChangeText={setName}
          placeholder={t('recurring.namePlaceholder')}
          autoFocus={!item}
          maxLength={60}
        />

        <View style={styles.block}>
          <FieldLabel>{t('recurring.amountEachMonth')}</FieldLabel>
          <SegmentedControl
            options={[
              { value: 'fixed', label: t('recurring.fixed') },
              { value: 'varies', label: t('common.varies') },
            ]}
            value={kind}
            onChange={setKind}
          />
          {kind === 'fixed' ? (
            <AmountField
              value={amount}
              onChange={setAmount}
              currency={currency}
              accessibilityLabel={t('recurring.amountEachMonth')}
            />
          ) : null}
          <Text style={styles.hint}>{t('recurring.variesHint')}</Text>
        </View>

        <View style={styles.block}>
          <FieldLabel>{t('common.category')}</FieldLabel>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {groups.map((g) => (
              <CategoryChip
                key={g.id}
                label={g.name}
                color={g.color}
                selected={g.id === groupId}
                onPress={() => setGroupId(g.id)}
              />
            ))}
          </ScrollView>
        </View>

        {subcategories.length > 0 ? (
          <View style={styles.block}>
            <FieldLabel>{t('common.subcategory')}</FieldLabel>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.chipScroll}
              contentContainerStyle={styles.chips}
              keyboardShouldPersistTaps="handled"
            >
              {subcategories.map((c) => (
                <CategoryChip
                  key={c.id}
                  label={c.name}
                  selected={c.id === effectiveCategoryId}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {item ? (
          <CheckRow
            title={t('common.paused')}
            subtitle={t('recurring.pausedHint')}
            value={paused}
            onChange={setPaused}
          />
        ) : (
          <CheckRow
            title={t('recurring.alsoAdd', { month: formatMonthName(initial.current, locale) })}
            subtitle={t('recurring.startsOn', { date: formatDayMonth(initial.nextStart, locale) })}
            value={alsoNow}
            onChange={setAlsoNow}
          />
        )}

        <PrimaryButton label={t('common.save')} onPress={save} disabled={!canSave} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -space.screenX },
  content: { gap: space.xl, paddingHorizontal: space.screenX },
  block: { gap: space.sm },
  hint: { ...type.small, color: colors.textSecondary },
  chipScroll: { marginRight: -space.screenX },
  chips: { gap: space.sm, paddingRight: space.screenX },
});
