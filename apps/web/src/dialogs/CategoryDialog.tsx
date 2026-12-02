// F5 add / edit a category or subcategory. {} → new category, { parent } → new subcategory in
// that category, { id } → edit (rename, recolour for categories, archive).
import {
  addGroup,
  addSubcategory,
  DuplicateNameError,
  getCategory,
  MissingNameError,
  updateCategory,
} from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import { useI18n } from '@expense-tracker/core/i18n';
import { useUiStore } from '@expense-tracker/core/store/ui';
import { groupPalette } from '@expense-tracker/core/theme/tokens';
import { useId, useState } from 'react';

import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { CheckRow, TextField } from '@/components/Fields';

export type CategoryDialogTarget = { id?: string; parent?: string };

function ColorSwatches({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (color: string) => void;
}) {
  const { t } = useI18n();
  const labelId = useId();
  const name = useId();
  return (
    <div className="field">
      <span id={labelId} className="field-label t-field-label">
        {t('categories.colour')}
      </span>
      <div className="swatches" role="radiogroup" aria-labelledby={labelId}>
        {groupPalette.map((swatch) => (
          <label key={swatch} className="swatch" title={swatch}>
            <input
              type="radio"
              name={name}
              className="visually-hidden"
              aria-label={t('categories.colourSwatch', { color: swatch })}
              checked={(value ?? '').toUpperCase() === swatch}
              onChange={() => onChange(swatch)}
            />
            <span className="swatch-color" style={{ background: swatch }} aria-hidden />
          </label>
        ))}
      </div>
    </div>
  );
}

export function CategoryDialog({
  target,
  onClose,
}: {
  target: CategoryDialogTarget;
  onClose: () => void;
}) {
  const showToast = useUiStore((s) => s.showToast);
  const { t } = useI18n();
  const errorId = useId();
  const [initial] = useState(() => {
    const db = getDb();
    const category = target.id ? getCategory(db, target.id) : undefined;
    const parentId = category ? category.parentId : (target.parent ?? null);
    return { category, parent: parentId ? getCategory(db, parentId) : undefined };
  });
  const { category, parent } = initial;
  const isGroup = !parent;

  const [name, setName] = useState(category?.name ?? '');
  const [color, setColor] = useState<string | null>(category?.color ?? null);
  const [archived, setArchived] = useState(category?.archived ?? false);
  const [error, setError] = useState<DuplicateNameError | MissingNameError | null>(null);

  const title = category
    ? isGroup
      ? t('categories.editTitle')
      : t('categories.editSubTitle')
    : isGroup
      ? t('categories.newTitle')
      : t('categories.newSubTitle', { name: parent.name });

  const save = () => {
    if (!name.trim()) return;
    const db = getDb();
    try {
      if (category) {
        updateCategory(db, category.id, { name, archived, ...(isGroup && color ? { color } : {}) });
      } else if (isGroup) {
        addGroup(db, name, color ?? undefined);
      } else {
        addSubcategory(db, parent.id, name);
      }
      onClose();
      showToast({ message: t('categories.saved', { name: name.trim() }) });
    } catch (e) {
      if (e instanceof DuplicateNameError || e instanceof MissingNameError) setError(e);
      else throw e;
    }
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form
        className="dialog-form"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <div className="field">
          <TextField
            label={t('categories.name')}
            value={name}
            onChange={(text) => {
              setName(text);
              setError(null);
            }}
            autoFocus={!category}
            maxLength={40}
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <p id={errorId} className="field-error t-meta cat-error" aria-live="polite">
            {error instanceof DuplicateNameError
              ? t('categories.duplicateName', { name: error.categoryName })
              : error
                ? t('categories.nameRequired')
                : null}
          </p>
        </div>

        {isGroup ? <ColorSwatches value={color} onChange={setColor} /> : null}

        {category ? (
          <CheckRow
            title={t('categories.archived')}
            subtitle={t('categories.archivedHint')}
            value={archived}
            onChange={setArchived}
          />
        ) : null}

        <Button type="submit" large block disabled={!name.trim()}>
          {t('common.save')}
        </Button>
      </form>
    </Dialog>
  );
}
