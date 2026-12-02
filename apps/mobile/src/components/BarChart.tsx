import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

import { useI18n } from '@expense-tracker/core/i18n';
import { colors, size, space, type } from '@expense-tracker/core/theme/tokens';

/** `empty` keeps a slot but draws nothing (so a short series keeps normal bar widths). */
export type Bar = { key: string; value: number; highlight?: boolean; empty?: boolean };

type Props = {
  bars: Bar[];
  height: number;
  gap: number;
  radius: number;
  /** Draws a dashed line labelled "avg" (in the app's language) at this value. */
  average?: number | null;
  accessibilityLabel: string;
};

/** Vertical bars scaled to the largest value (or the average, if higher). Highlighted bars are dark. */
export function BarChart({ bars, height, gap, radius, average, accessibilityLabel }: Props) {
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const max = Math.max(1, average ?? 0, ...bars.map((b) => b.value));
  const avgTop = average ? height - (average / max) * height : null;
  // Put "avg" over the lower of the two end bars so it doesn't sit on a tall one.
  const labelLeft = (bars[0]?.value ?? 0) < (bars[bars.length - 1]?.value ?? 0);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ height }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      <View style={[styles.bars, { gap, height }]}>
        {bars.map((bar) => (
          <View
            key={bar.key}
            style={{
              flex: 1,
              height: Math.max(size.minBar, (bar.value / max) * height),
              borderRadius: radius,
              backgroundColor: bar.empty
                ? 'transparent'
                : bar.highlight
                  ? colors.primaryText
                  : colors.chartMuted,
            }}
          />
        ))}
      </View>
      {avgTop !== null && width > 0 ? (
        <>
          <Svg width={width} height={2} style={[styles.avgLine, { top: avgTop - 1 }]}>
            <Line
              x1={0}
              y1={1}
              x2={width}
              y2={1}
              stroke={colors.textSecondary}
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          </Svg>
          <Text
            style={[
              styles.avgLabel,
              labelLeft ? styles.avgLabelLeft : styles.avgLabelRight,
              { top: avgTop - 20 },
            ]}
          >
            {t('history.avg')}
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: 'row', alignItems: 'flex-end' },
  avgLine: { position: 'absolute', left: 0 },
  avgLabel: {
    ...type.axisSmall,
    position: 'absolute',
    color: colors.textSecondary,
    backgroundColor: colors.surface,
  },
  avgLabelRight: { right: 0, paddingLeft: space.xs },
  avgLabelLeft: { left: 0, paddingRight: space.xs },
});
