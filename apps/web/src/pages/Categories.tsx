// F5 Manage categories: each category with its subcategories in a card. Reorder with the up/down
// buttons, edit (rename, recolour, archive) in a dialog.
import '@/styles/categories.css';

import { type CategoryNode, categoryTree, moveCategory } from '@expense-tracker/core/db/categories';
import { getDb } from '@expense-tracker/core/db/client';
import type { Category } from '@expense-tracker/core/db/schema';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useState } from 'react';

import { Button, IconButton } from '@/components/Button';
import { GroupDot } from '@/components/GroupDot';
import { PageHeader } from '@/components/PageHeader';
import { CategoryDialog, type CategoryDialogTarget } from '@/dialogs/CategoryDialog';

const moveId = (id: string, direction: -1 | 1) => `move-${id}-${direction < 0 ? 'up' : 'down'}`;

function ArchivedTag() {
  return <span className="tag t-tag">Archived</span>;
}

function MoveButtons({ item, siblings }: { item: Category; siblings: Category[] }) {
  const index = siblings.findIndex((s) => s.id === item.id);
  const move = (direction: -1 | 1) => {
    moveCategory(getDb(), item.id, direction);
    // Keep the keyboard on the moved row: same button, or the other one once it hits an end.
    setTimeout(() => {
      const same = document.getElementById(moveId(item.id, direction));
      const target = same && !(same as HTMLButtonElement).disabled ? same : null;
      (target ?? document.getElementById(moveId(item.id, direction < 0 ? 1 : -1)))?.focus();
    });
  };
  return (
    <div className="cat-moves">
      <IconButton
        id={moveId(item.id, -1)}
        icon={ChevronUp}
        label={`Move ${item.name} up`}
        onClick={() => move(-1)}
        disabled={index <= 0}
      />
      <IconButton
        id={moveId(item.id, 1)}
        icon={ChevronDown}
        label={`Move ${item.name} down`}
        onClick={() => move(1)}
        disabled={index === siblings.length - 1}
      />
    </div>
  );
}

function GroupCard({
  group,
  groups,
  onEdit,
}: {
  group: CategoryNode;
  groups: CategoryNode[];
  onEdit: (target: CategoryDialogTarget) => void;
}) {
  const entries = `${group.expenseCount} ${group.expenseCount === 1 ? 'entry' : 'entries'}`;
  return (
    <li className="card cat-card">
      <div className="cat-row cat-group-row">
        <button
          type="button"
          className="cat-row-main"
          aria-label={`${group.name}, ${entries}${group.archived ? ', archived' : ''}`}
          title="Edit this category"
          onClick={() => onEdit({ id: group.id })}
        >
          <GroupDot color={group.color} />
          <span className="row-main">
            <span className="t-row-title-strong">{group.name}</span>
            <span className="t-small muted">{entries}</span>
          </span>
          {group.archived ? <ArchivedTag /> : null}
        </button>
        {!group.archived ? <MoveButtons item={group} siblings={groups} /> : null}
      </div>
      {!group.archived ? (
        <ul className="cat-subs">
          {group.subcategories.map((sub) => (
            <li key={sub.id} className="cat-row">
              <button
                type="button"
                className="cat-row-main cat-sub-main"
                aria-label={`${sub.name}${sub.archived ? ', archived' : ''}`}
                title="Edit this subcategory"
                onClick={() => onEdit({ id: sub.id })}
              >
                <span className="row-main t-list-item">{sub.name}</span>
                {sub.archived ? <ArchivedTag /> : null}
              </button>
              <MoveButtons item={sub} siblings={group.subcategories} />
            </li>
          ))}
          <li className="cat-row">
            <button
              type="button"
              className="cat-row-main cat-sub-main cat-add"
              aria-label={`Add a subcategory to ${group.name}`}
              onClick={() => onEdit({ parent: group.id })}
            >
              <Plus size={18} strokeWidth={1.75} aria-hidden />
              <span className="t-body">Add subcategory</span>
            </button>
          </li>
        </ul>
      ) : null}
    </li>
  );
}

export function CategoriesPage() {
  const [editing, setEditing] = useState<CategoryDialogTarget | null>(null);
  const tree = useDbQuery(categoryTree);
  const active = tree.filter((g) => !g.archived);
  const archived = tree.filter((g) => g.archived);

  return (
    <div className="page">
      <PageHeader title="Manage categories">
        <Button icon={Plus} variant="secondary" onClick={() => setEditing({})}>
          Add category
        </Button>
      </PageHeader>
      <p className="t-meta muted cat-intro">
        Categories are the chips you pick when adding an expense. Subcategories share their
        category’s colour. Archive what you no longer use: past entries keep it.
      </p>

      <ul className="cat-grid" aria-label="Categories">
        {active.map((group) => (
          <GroupCard key={group.id} group={group} groups={active} onEdit={setEditing} />
        ))}
      </ul>

      {archived.length > 0 ? (
        <section className="cat-archived" aria-labelledby="cat-archived-label">
          <h2 id="cat-archived-label" className="t-label muted">
            Archived
          </h2>
          <ul className="cat-grid">
            {archived.map((group) => (
              <GroupCard key={group.id} group={group} groups={archived} onEdit={setEditing} />
            ))}
          </ul>
        </section>
      ) : null}

      {editing ? (
        <CategoryDialog
          key={editing.id ?? `new-${editing.parent ?? 'category'}`}
          target={editing}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
