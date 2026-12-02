// F5 add / edit a category (UI name for a group) or subcategory (sheet). /categories/edit → new group,
// ?parent=<group id> → new subcategory, ?id=<category id> → edit.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/Button';
import { CheckRow, FieldLabel, TextField } from '@/components/FormFields';
import { Sheet } from '@/components/Sheet';
import {
  addGroup,
  addSubcategory,
  DuplicateNameError,
  getCategory,
  updateCategory,
} from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { colors, groupPalette, space, type } from '@expense-tracker/core/theme/tokens';

function close() {
  if (router.canGoBack()) router.back();
  else router.replace('/categories');
}

export default function EditCategoryScreen() {
  const { id, parent } = useLocalSearchParams<{ id?: string; parent?: string }>();
  const showToast = useUiStore((s) => s.showToast);
  const [initial] = useState(() => {
    const db = getDb();
    const category = id ? getCategory(db, id) : undefined;
    const parentId = category ? category.parentId : (parent ?? null);
    return { category, parent: parentId ? getCategory(db, parentId) : undefined };
  });
  const { category } = initial;
  const isGroup = !initial.parent;

  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState<string | null>(category?.color ?? null);
  const [archived, setArchived] = useState(category?.archived ?? false);
  const [error, setError] = useState<string | null>(null);

  const title = category
    ? isGroup
      ? 'Edit category'
      : 'Edit subcategory'
    : isGroup
      ? 'New category'
      : `New in ${initial.parent?.name}`;

  const save = () => {
    const db = getDb();
    try {
      if (category) {
        updateCategory(db, category.id, { name, archived, ...(isGroup && color ? { color } : {}) });
      } else if (isGroup) {
        addGroup(db, name, color ?? undefined);
      } else {
        addSubcategory(db, initial.parent!.id, name);
      }
      close();
      showToast({ message: `Saved ${name.trim()}` });
    } catch (e) {
      if (e instanceof DuplicateNameError) setError(e.message);
      else throw e;
    }
  };

  return (
    <Sheet title={title} onClose={close}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.block}>
          <TextField
            label="Name"
            value={name}
            onChangeText={(text) => {
              setName(text);
              setError(null);
            }}
            autoFocus={!category}
            maxLength={40}
          />
          {error ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {error}
            </Text>
          ) : null}
        </View>

        {isGroup ? (
          <View style={styles.block}>
            <FieldLabel>Colour</FieldLabel>
            <View style={styles.swatches} accessibilityRole="radiogroup">
              {groupPalette.map((swatch) => {
                const selected = (color ?? '').toUpperCase() === swatch;
                return (
                  <Pressable
                    key={swatch}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    accessibilityLabel={`Colour ${swatch}`}
                    onPress={() => setColor(swatch)}
                    style={[styles.swatchRing, selected && styles.swatchRingOn]}
                  >
                    <View style={[styles.swatch, { backgroundColor: swatch }]} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {category ? (
          <CheckRow
            title="Archived"
            subtitle="Hidden when adding expenses; past entries keep it"
            value={archived}
            onChange={setArchived}
          />
        ) : null}

        <PrimaryButton label="Save" onPress={save} disabled={!name.trim()} />
      </ScrollView>
    </Sheet>
  );
}

const SWATCH = 32;

const styles = StyleSheet.create({
  scroll: { flexGrow: 0, marginHorizontal: -space.screenX },
  content: { gap: space.xl, paddingHorizontal: space.screenX },
  block: { gap: space.sm },
  error: { ...type.meta, color: colors.error },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  swatchRing: {
    width: SWATCH + 12,
    height: SWATCH + 12,
    borderRadius: (SWATCH + 12) / 2,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchRingOn: { borderColor: colors.accent },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2 },
});
