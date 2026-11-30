import {
  Car,
  Dumbbell,
  Ellipsis,
  Gift,
  Landmark,
  type LucideIcon,
  Plane,
  Receipt,
  Repeat,
  ShoppingBasket,
  Utensils,
  Zap,
} from 'lucide-react-native';
import { createElement } from 'react';
import { View } from 'react-native';

import { colors, radius, size } from '@/theme/tokens';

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
  plane: Plane,
  'more-horizontal': Ellipsis,
};

export const iconFor = (name: string | null | undefined): LucideIcon =>
  (name && ICONS[name]) || Repeat;

/** Violet rounded tile with a category icon (Recurring screens). */
export function IconTile({
  icon,
  tileSize = size.tile,
}: {
  icon: string | null | undefined;
  tileSize?: number;
}) {
  return (
    <View
      style={{
        width: tileSize,
        height: tileSize,
        borderRadius: tileSize > size.tile ? radius.tile : radius.segmentItem,
        backgroundColor: colors.recurringTint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {createElement(iconFor(icon), { size: 18, color: colors.recurringIcon, strokeWidth: 1.5 })}
    </View>
  );
}
