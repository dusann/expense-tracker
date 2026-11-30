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
  Upload,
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
  upload: Upload,
};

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
  /** Violet for recurring items, grey for neutral tiles (e.g. the backup reminder). */
  tone?: 'recurring' | 'neutral';
}) {
  return (
    <View
      style={{
        width: tileSize,
        height: tileSize,
        borderRadius: tileSize > size.tile ? radius.tile : radius.segmentItem,
        backgroundColor: tone === 'recurring' ? colors.recurringTint : colors.neutralTint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {createElement(iconFor(icon), {
        size: 18,
        color: tone === 'recurring' ? colors.recurringIcon : colors.textSecondary,
        strokeWidth: 1.5,
      })}
    </View>
  );
}
