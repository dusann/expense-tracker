import { View } from 'react-native';

import { colors, groupColors, size as sizes } from '@expense-tracker/core/theme/tokens';

/** Category colour dot; `null` colour = Uncategorized (grey outline). */
export function GroupDot({
  color,
  size = sizes.groupDot,
}: {
  color: string | null;
  size?: number;
}) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  return color ? (
    <View style={[shape, { backgroundColor: color }]} />
  ) : (
    <View
      style={[
        shape,
        {
          borderWidth: 1.5,
          borderColor: groupColors.uncategorized,
          backgroundColor: colors.surface,
        },
      ]}
    />
  );
}
