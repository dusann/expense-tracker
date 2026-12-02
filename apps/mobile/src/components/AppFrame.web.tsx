import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, layout } from '@expense-tracker/core/theme/tokens';

/** Web: centre the phone layout in a column so it stays usable on desktop browsers. */
export function AppFrame({ children }: PropsWithChildren) {
  return (
    <View style={styles.page}>
      <View style={styles.column}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', backgroundColor: colors.segmentedBg },
  column: {
    flex: 1,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    backgroundColor: colors.bg,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
});
