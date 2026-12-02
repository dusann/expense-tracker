import type { PropsWithChildren } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, size as sizes } from '@expense-tracker/core/theme/tokens';

export type DonutSegment = { value: number; color: string };

type Props = PropsWithChildren<{
  segments: DonutSegment[];
  size?: number;
  stroke?: number;
  accessibilityLabel: string;
}>;

/** Ring chart starting at 12 o'clock, clockwise, with small gaps between segments. */
export function Donut({
  segments,
  size = sizes.donut,
  stroke = sizes.donutStroke,
  accessibilityLabel,
  children,
}: Props) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const visible = segments.filter((s) => s.value > 0);
  const total = visible.reduce((sum, s) => sum + s.value, 0);
  const gap = visible.length > 1 ? sizes.donutGap : 0;

  const arcs = visible.reduce<{ color: string; dash: number; offset: number }[]>((acc, s) => {
    const prev = acc[acc.length - 1];
    const offset = prev ? prev.offset + prev.dash + gap : 0;
    const length = (s.value / total) * c;
    return [...acc, { color: s.color, dash: Math.max(0, length - gap), offset }];
  }, []);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size }}
    >
      {/* Rotated with a view style (not an SVG transform, which react-native-svg maps to an invalid
          DOM attribute on web) so segments start at 12 o'clock. */}
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={styles.rotated}>
        <>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={colors.track}
            strokeWidth={stroke}
            fill="none"
          />
          {arcs.map((arc, i) => (
            <Circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={r}
              stroke={arc.color}
              strokeWidth={stroke}
              strokeDasharray={`${arc.dash} ${c}`}
              strokeDashoffset={-arc.offset}
              fill="none"
            />
          ))}
        </>
      </Svg>
      <View style={styles.center}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  rotated: { transform: [{ rotate: '-90deg' }] },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
});
