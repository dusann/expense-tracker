// F8 Recurring expenses: the template grouped by category with subtotals, and the monthly total.
// Rows open the New / edit dialog (pause and delete live there, as on mobile).
import '@/styles/recurring.css';

import {
  type RecurringCategory,
  type RecurringItemRow,
  recurringOverview,
} from '@expense-tracker/core/db/recurring';
import { getCurrency, getMonthStartDay } from '@expense-tracker/core/db/repository';
import { useDbQuery } from '@expense-tracker/core/hooks/useDbQuery';
import { type I18n, useI18n } from '@expense-tracker/core/i18n';
import { ordinal } from '@expense-tracker/core/lib/dates';
import { formatAmount } from '@expense-tracker/core/lib/money';
import {
  Car,
  Dumbbell,
  Ellipsis,
  Gift,
  House,
  Landmark,
  type LucideIcon,
  Plane,
  Plus,
  Receipt,
  Repeat,
  ShoppingBasket,
  Upload,
  Utensils,
  Zap,
} from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { GroupDot } from '@/components/GroupDot';
import { PageHeader } from '@/components/PageHeader';
import { RecurringDialog } from '@/dialogs/RecurringDialog';

/** Lucide icons by the names stored on categories (seed-data.json), as on mobile. */
const ICONS: Record<string, LucideIcon> = {
  repeat: Repeat,
  zap: Zap,
  car: Car,
  receipt: Receipt,
  landmark: Landmark,
  dumbbell: Dumbbell,
  utensils: Utensils,
  'shopping-basket': ShoppingBasket,
  gift: Gift,
  house: House,
  plane: Plane,
  'more-horizontal': Ellipsis,
  upload: Upload,
};

function IconTile({ icon }: { icon: string | null }) {
  const Icon = (icon && ICONS[icon]) || Repeat;
  return (
    <span className="icon-tile icon-tile-recurring" aria-hidden>
      <Icon size={18} strokeWidth={1.5} />
    </span>
  );
}

function Tag({ variant }: { variant: 'paused' | 'varies' }) {
  const { t } = useI18n();
  return variant === 'paused' ? (
    <span className="tag t-tag">{t('common.paused')}</span>
  ) : (
    <span className="tag tag-varies t-tag">{t('common.varies')}</span>
  );
}

/** Amount, or a Varies / Paused tag, for one item. */
function ItemValue({ item, large }: { item: RecurringItemRow; large?: boolean }) {
  if (!item.active) return <Tag variant="paused" />;
  if (item.defaultAmountMinor === null) return <Tag variant="varies" />;
  return (
    <span className={large ? 't-row-amount' : 't-small-amount muted'}>
      {formatAmount(item.defaultAmountMinor)}
    </span>
  );
}

const describe = (item: RecurringItemRow, currency: string, t: I18n['t']) =>
  !item.active
    ? t('recurring.itemPaused', { name: item.name })
    : item.defaultAmountMinor === null
      ? t('recurring.itemVaries', { name: item.name })
      : t('recurring.itemAmount', {
          name: item.name,
          amount: formatAmount(item.defaultAmountMinor),
          currency,
        });

function CategoryBlock({
  category,
  currency,
  onEdit,
}: {
  category: RecurringCategory;
  currency: string;
  onEdit: (id: string) => void;
}) {
  const { t } = useI18n();
  const [only] = category.items;
  // Single-item categories show only the category row (F8), with the item's name if it differs.
  if (category.items.length === 1 && only) {
    return (
      <li className="rec-block">
        <button
          type="button"
          className="rec-head rec-single"
          aria-label={describe(only, currency, t)}
          title={t('recurring.editTooltip')}
          onClick={() => onEdit(only.id)}
        >
          <IconTile icon={category.icon} />
          <span className="row-main">
            <span className="t-row-title-strong">{category.name}</span>
            {only.name !== category.name ? (
              <span className="t-small muted">{only.name}</span>
            ) : null}
          </span>
          <ItemValue item={only} large />
        </button>
      </li>
    );
  }

  const anyActive = category.items.some((i) => i.active);
  return (
    <li className="rec-block">
      <div className="rec-head">
        <IconTile icon={category.icon} />
        <h2 className="row-main t-row-title-strong">{category.name}</h2>
        {category.subtotalMinor > 0 ? (
          <span className="t-row-amount">{formatAmount(category.subtotalMinor)}</span>
        ) : anyActive ? (
          <Tag variant="varies" />
        ) : (
          <Tag variant="paused" />
        )}
      </div>
      <ul className="rec-items">
        {category.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              className="rec-item"
              aria-label={describe(item, currency, t)}
              title={t('recurring.editTooltip')}
              onClick={() => onEdit(item.id)}
            >
              <span className="row-main t-list-item">{item.name}</span>
              <ItemValue item={item} />
            </button>
          </li>
        ))}
      </ul>
    </li>
  );
}

/** null = closed; {} = new item; { id } = edit. */
type Editing = { id?: string } | null;

export function RecurringPage() {
  const { t, locale } = useI18n();
  const [editing, setEditing] = useState<Editing>(null);
  const { overview, currency, monthStartDay } = useDbQuery((db) => ({
    overview: recurringOverview(db),
    currency: getCurrency(db),
    monthStartDay: getMonthStartDay(db),
  }));
  const group = overview.groups.length === 1 ? overview.groups[0] : undefined;
  const active = t('recurring.active', { count: overview.activeCount });
  const counts = overview.pausedCount
    ? t('recurring.activeAndPaused', {
        active,
        paused: t('recurring.paused', { count: overview.pausedCount }),
      })
    : active;

  return (
    <div className="page">
      <PageHeader title={t('recurring.title')}>
        <Button icon={Plus} variant="secondary" onClick={() => setEditing({})}>
          {t('recurring.add')}
        </Button>
      </PageHeader>

      <div className="rec-layout">
        <section className="card rec-summary" aria-label={t('recurring.monthlyTotal')}>
          <p className="t-meta muted">
            {t('recurring.addedOn', { day: ordinal(monthStartDay, locale) })}
          </p>
          <p className="rec-kpi">
            <span className="t-kpi">{formatAmount(overview.monthlyTotalMinor)}</span>
            <span className="t-body muted">{t('common.perMonth', { amount: currency })}</span>
          </p>
          {overview.activeCount + overview.pausedCount > 0 ? (
            <p className="rec-counted t-meta muted">
              {group ? <GroupDot color={group.color} /> : null}
              <span>
                {group
                  ? t('recurring.countedUnder', { group: group.name, counts })
                  : t('recurring.across', { count: overview.groups.length, counts })}
              </span>
            </p>
          ) : null}
        </section>

        <section className="card rec-template" aria-label={t('recurring.template')}>
          {overview.categories.length > 0 ? (
            <ul className="rec-list">
              {overview.categories.map((category) => (
                <CategoryBlock
                  key={category.categoryId}
                  category={category}
                  currency={currency}
                  onEdit={(id) => setEditing({ id })}
                />
              ))}
            </ul>
          ) : (
            <p className="empty t-meta">{t('recurring.empty')}</p>
          )}
        </section>
      </div>

      {editing ? (
        <RecurringDialog
          key={editing.id ?? 'new'}
          id={editing.id}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}
