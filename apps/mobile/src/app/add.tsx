// F1 quick add, and edit mode via /add?id=<expense id>. Presented as a bottom sheet (modal route).
// F12: the scan screen opens it with ?amount&spentAt&receiptRef&shopId from a receipt's QR: amount and
// date are filled in, the shop's last category is pre-selected, and a receipt added before is caught.
import { router, useLocalSearchParams } from 'expo-router';
import { Trash } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { IconButton, PrimaryButton } from '@/components/Button';
import { CategoryChip } from '@/components/CategoryChip';
import { DateField } from '@/components/DateField';
import { Keypad } from '@/components/Keypad';
import { Sheet } from '@/components/Sheet';
import { TripToggle } from '@/components/TripToggle';
import { getDb } from '@expense-tracker/core/db/client';
import {
  addExpense,
  deleteExpense,
  getCurrency,
  getExpense,
  listCategories,
  listChipGroups,
  restoreExpense,
  restoreExpenseSnapshot,
  updateExpense,
} from '@expense-tracker/core/db/repository';
import { findReceiptExpense, receiptCategory } from '@expense-tracker/core/db/receipts';
import { getActiveTrip, getTrip } from '@expense-tracker/core/db/trips';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { useHardwareKeys } from '@/hooks/useHardwareKeys';
import { useI18n } from '@expense-tracker/core/i18n';
import { formatWhen, toLocalIso } from '@expense-tracker/core/lib/dates';
import {
  applyKey,
  formatKeypadInput,
  inputFromMinor,
  type KeypadKey,
} from '@expense-tracker/core/lib/keypad';
import { formatAmount, parseAmountInput } from '@expense-tracker/core/lib/money';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, radius, size, space, type } from '@expense-tracker/core/theme/tokens';

const KEYPAD_KEYS = new Set(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', ',']);

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function AddExpenseScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    amount?: string;
    spentAt?: string;
    receiptRef?: string;
    shopId?: string;
  }>();
  const { id } = params;
  const { t, locale } = useI18n();
  const showToast = useUiStore((s) => s.showToast);

  // Read once when the sheet opens: edits must not be overwritten by live updates.
  const [initial] = useState(() => {
    const db = getDb();
    const existing = id ? getExpense(db, id) : undefined;
    const receipt =
      !existing && params.receiptRef && params.amount && params.spentAt
        ? {
            amountMinor: Number(params.amount),
            spentAt: params.spentAt,
            receiptRef: params.receiptRef,
            shopId: params.shopId ?? null,
          }
        : undefined;
    const categoryId =
      existing?.categoryId ?? (receipt?.shopId ? receiptCategory(db, receipt.shopId) : null);
    const category = categoryId
      ? listCategories(db, { includeArchived: true }).find((c) => c.id === categoryId)
      : undefined;
    // F9: a new expense joins the active trip by default; an existing one keeps its own trip.
    const trip = existing
      ? existing.tripId
        ? getTrip(db, existing.tripId)
        : undefined
      : getActiveTrip(db);
    return {
      existing,
      receipt,
      duplicate: receipt ? findReceiptExpense(db, receipt.receiptRef) : null,
      groupId: category ? (category.parentId ?? category.id) : null,
      currency: getCurrency(db),
      trip,
    };
  });
  const { existing, receipt, duplicate, currency } = initial;
  const groups = useDbQuery(listChipGroups);

  const [input, setInput] = useState(() =>
    existing
      ? inputFromMinor(existing.amountMinor)
      : receipt
        ? inputFromMinor(receipt.amountMinor)
        : '',
  );
  const [groupId, setGroupId] = useState<string | null>(initial.groupId);
  const [note, setNote] = useState(existing?.note ?? '');
  const [now] = useState(() => new Date());
  const [spentAt, setSpentAt] = useState<string | null>(
    existing?.spentAt ?? receipt?.spentAt ?? null,
  );
  const [onTrip, setOnTrip] = useState(initial.trip !== undefined);
  const tripId = onTrip && initial.trip ? initial.trip.id : null;

  const amountMinor = parseAmountInput(input);
  const canSave = amountMinor !== null && amountMinor > 0;

  const press = (key: KeypadKey) => setInput((current) => applyKey(current, key));

  /** The receipt was added before: open that expense instead of adding it twice. */
  const openDuplicate = () => {
    if (duplicate) router.replace({ pathname: '/add', params: { id: duplicate.id } });
  };

  const save = () => {
    if (duplicate) return openDuplicate();
    if (!canSave) return;
    const db = getDb();
    // Keep a subcategory (e.g. Utilities) unless the user picked a different group.
    const categoryId = existing && groupId === initial.groupId ? existing.categoryId : groupId;
    if (existing) {
      updateExpense(db, existing.id, {
        amountMinor,
        categoryId,
        note,
        spentAt: spentAt ?? existing.spentAt,
        tripId,
      });
      close();
      showToast({
        message: t('expense.updated'),
        actionLabel: t('common.undo'),
        onAction: () => restoreExpenseSnapshot(getDb(), existing),
      });
    } else {
      // An untouched date means "now" at the moment of saving.
      const row = addExpense(db, {
        amountMinor,
        categoryId,
        note,
        spentAt: spentAt ?? undefined,
        tripId,
        receiptRef: receipt?.receiptRef,
        shopId: receipt?.shopId,
      });
      close();
      showToast({
        message: t('expense.saved', { amount: formatAmount(row.amountMinor), currency }),
        actionLabel: t('common.undo'),
        onAction: () => deleteExpense(getDb(), row.id),
      });
    }
  };

  const remove = () => {
    if (!existing) return;
    deleteExpense(getDb(), existing.id);
    close();
    showToast({
      message: t('expense.deleted'),
      actionLabel: t('common.undo'),
      onAction: () => restoreExpense(getDb(), existing.id),
    });
  };

  // Web: type the amount on a physical keyboard; Enter saves, Escape closes.
  useHardwareKeys((key) => {
    const shortcuts: Record<string, () => void> = {
      Escape: close,
      Enter: save,
      Backspace: () => press('backspace'),
      '.': () => press(','),
    };
    const action =
      shortcuts[key] ?? (KEYPAD_KEYS.has(key) ? () => press(key as KeypadKey) : undefined);
    action?.();
    return action !== undefined;
  });

  return (
    <Sheet
      title={existing ? t('expense.edit') : t('expense.new')}
      onClose={close}
      headerActions={
        existing ? (
          <IconButton
            icon={Trash}
            accessibilityLabel={t('expense.delete')}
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
        <View
          style={styles.amountRow}
          accessible
          accessibilityRole="text"
          accessibilityLabel={t('expense.amountLabel', {
            amount: formatKeypadInput(input),
            currency,
          })}
        >
          <Text
            style={[styles.amount, !input && styles.amountEmpty]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {formatKeypadInput(input)}
          </Text>
          <View style={styles.caret} />
          <Text style={styles.currency}>{currency}</Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.sectionLabel}>{t('expense.categoryOptional')}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.chipScroll}
            contentContainerStyle={styles.chips}
            keyboardShouldPersistTaps="handled"
          >
            {groups.map((group) => (
              <CategoryChip
                key={group.id}
                label={group.name}
                color={group.color}
                selected={group.id === groupId}
                onPress={() => setGroupId(group.id === groupId ? null : group.id)}
              />
            ))}
          </ScrollView>
          {initial.trip ? (
            <TripToggle name={initial.trip.name} value={onTrip} onChange={setOnTrip} />
          ) : null}
        </View>

        <View style={styles.fields}>
          <View style={styles.noteField}>
            <Text style={styles.fieldLabel}>{t('common.note')}</Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t('common.optional')}
              placeholderTextColor={colors.textDisabled}
              returnKeyType="done"
              onSubmitEditing={save}
              maxLength={120}
              style={styles.input}
              accessibilityLabel={t('common.note')}
            />
          </View>
          <DateField value={spentAt ?? toLocalIso(now)} onChange={setSpentAt} now={now} />
        </View>

        {receipt ? (
          <Text
            style={[styles.receiptNote, duplicate && styles.receiptDuplicate]}
            accessibilityRole={duplicate ? 'alert' : 'text'}
          >
            {duplicate
              ? t('receipts.alreadyAdded', {
                  date: formatWhen(duplicate.spentAt, now, { withTime: 'always', locale }),
                })
              : t('receipts.fromReceipt', {
                  date: formatWhen(receipt.spentAt, now, { withTime: 'always', locale }),
                })}
          </Text>
        ) : null}

        {duplicate ? (
          <PrimaryButton label={t('receipts.openExisting')} onPress={openDuplicate} />
        ) : (
          <PrimaryButton label={t('common.save')} onPress={save} disabled={!canSave} />
        )}

        <Keypad onKey={press} />
      </ScrollView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -space.screenX },
  content: { gap: space.xl, paddingHorizontal: space.screenX },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingTop: space.xs,
    paddingBottom: space.sm,
  },
  amount: { ...type.amountInput, color: colors.text, flexShrink: 1 },
  amountEmpty: { color: colors.textDisabled },
  caret: {
    width: size.caretWidth,
    height: size.caretHeight,
    backgroundColor: colors.accent,
  },
  currency: {
    ...type.currency,
    color: colors.textSecondary,
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
  block: { gap: 10 },
  receiptNote: { ...type.meta, color: colors.textSecondary, textAlign: 'center' },
  receiptDuplicate: { color: colors.error },
  sectionLabel: { ...type.label, color: colors.textSecondary },
  chipScroll: { marginRight: -space.screenX },
  chips: { gap: space.sm, paddingRight: space.screenX },
  fields: { flexDirection: 'row', gap: space.md, alignItems: 'flex-end' },
  noteField: { flex: 1, gap: 6 },
  fieldLabel: { ...type.fieldLabel, color: colors.textSecondary },
  input: {
    ...type.input,
    height: size.input,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: space.md,
    color: colors.text,
    backgroundColor: colors.surface,
  },
});
