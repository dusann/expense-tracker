import { colors, size as sizes } from '@expense-tracker/core/theme/tokens';
import type { ReactNode } from 'react';

export type DonutSegment = { value: number; color: string };

type Props = {
  segments: DonutSegment[];
  size?: number;
  stroke?: number;
  label: string;
  children?: ReactNode;
};

/** Ring chart starting at 12 o'clock, clockwise, with small gaps between segments (as on mobile). */
export function Donut({
  segments,
  size = sizes.donut,
  stroke = sizes.donutStroke,
  label,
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
    <div className="donut" role="img" aria-label={label} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.track}
          strokeWidth={stroke}
          fill="none"
        />
        {arcs.map((arc, i) => (
          <circle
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
      </svg>
      <div className="donut-center">{children}</div>
    </div>
  );
}
