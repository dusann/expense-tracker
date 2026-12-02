import { useI18n } from '@expense-tracker/core/i18n';
import { colors, size } from '@expense-tracker/core/theme/tokens';

/** `empty` keeps a slot but draws nothing (so a short series keeps normal bar widths). */
export type Bar = {
  key: string;
  value: number;
  highlight?: boolean;
  empty?: boolean;
  /** Hover text (e.g. "3 Dec: 2.400 RSD"). */
  title?: string;
  /** Mouse shortcut only (the chart is one image to assistive tech): pages that use it also
   *  offer the same action as a real button, e.g. History's month list. */
  onClick?: () => void;
};

type Props = {
  bars: Bar[];
  height: number;
  gap: number;
  radius: number;
  /** Draws a dashed line labelled "avg" (in the app's language) at this value. */
  average?: number | null;
  label: string;
};

/** Vertical bars scaled to the largest value (or the average, if higher). Highlighted bars are dark. */
export function BarChart({ bars, height, gap, radius, average, label }: Props) {
  const { t } = useI18n();
  const max = Math.max(1, average ?? 0, ...bars.map((b) => b.value));
  const avgTop = average ? height - (average / max) * height : null;
  // Put "avg" over the lower of the two end bars so it doesn't sit on a tall one.
  const labelLeft = (bars[0]?.value ?? 0) < (bars[bars.length - 1]?.value ?? 0);

  return (
    <div className="bar-chart" role="img" aria-label={label} style={{ height }}>
      <div className="bars" style={{ gap }}>
        {bars.map((bar) => (
          <div
            key={bar.key}
            className="bar"
            title={bar.title}
            onClick={bar.onClick}
            style={{
              height: Math.max(size.minBar, (bar.value / max) * height),
              borderRadius: radius,
              cursor: bar.onClick ? 'pointer' : undefined,
              background: bar.empty
                ? 'transparent'
                : bar.highlight
                  ? colors.primaryText
                  : colors.chartMuted,
            }}
          />
        ))}
      </div>
      {avgTop !== null ? (
        <div className="bar-avg" style={{ top: avgTop }} aria-hidden>
          <span
            className="bar-avg-label t-axis-small"
            style={labelLeft ? { left: 0 } : { right: 0 }}
          >
            {t('history.avg')}
          </span>
        </div>
      ) : null}
    </div>
  );
}
