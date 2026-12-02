import {
  Car,
  Dumbbell,
  Ellipsis,
  Gift,
  House,
  Landmark,
  type LucideIcon,
  Plane,
  Receipt,
  Repeat,
  Upload,
  ShoppingBasket,
  Utensils,
  Zap,
} from 'lucide-react-native';
import { createElement } from 'react';
import { View } from 'react-native';

import { colors, radius, size } from '@expense-tracker/core/theme/tokens';

/** Lucide icons by the names stored on categories (design/seed-data.json). */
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

const TILE = {
  recurring: { background: colors.recurringTint, icon: colors.recurringIcon },
  neutral: { background: colors.neutralTint, icon: colors.textSecondary },
  brand: { background: colors.selectedTint, icon: colors.primaryText },
} as const;

export const iconFor = (name: string | null | undefined): LucideIcon =>
  (name && ICONS[name]) || Repeat;

/** Rounded tile with a category icon: violet on Recurring screens, grey when neutral. */
export function IconTile({
  icon,
  tileSize = size.tile,
  tone = 'recurring',
}: {
  icon: string | null | undefined;
  tileSize?: number;
  /** Violet for recurring items, grey for neutral tiles, green for trips. */
  tone?: 'recurring' | 'neutral' | 'brand';
}) {
  return (
    <View
      style={{
        width: tileSize,
        height: tileSize,
        borderRadius: tileSize > size.tile ? radius.tile : radius.segmentItem,
        backgroundColor: TILE[tone].background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {createElement(iconFor(icon), {
        size: 18,
        color: TILE[tone].icon,
        strokeWidth: 1.5,
      })}
    </View>
  );
}
