// Core design tokens → CSS: custom properties (--c-*, --s-*, --r-*, --z-*, --d-*) and one class per
// text style (.t-hero, .t-body…). The stylesheet uses only these, so no colour or size is
// hard-coded in the web app (same rule as mobile).
import {
  colors,
  desktop,
  fonts,
  opacity,
  radius,
  size,
  space,
  type,
} from '@expense-tracker/core/theme/tokens';

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** 'Poppins_600SemiBold' → Poppins 600; 'DMSans_700Bold' → DM Sans 700 (Fontsource names). */
export function fontFace(name: string): { family: string; weight: number } {
  const [family = '', style = ''] = name.split('_');
  return {
    family: family === 'DMSans' ? 'DM Sans' : family,
    weight: Number(style.slice(0, 3)) || 400,
  };
}

const FALLBACK = 'system-ui, -apple-system, "Segoe UI", sans-serif';

type TextStyle = {
  fontFamily: string;
  fontSize: number;
  letterSpacing?: number;
  lineHeight?: number;
  textTransform?: string;
  fontVariant?: readonly string[];
};

function textClass(name: string, style: TextStyle): string {
  const face = fontFace(style.fontFamily);
  const rules = [
    `font-family: "${face.family}", ${FALLBACK}`,
    `font-weight: ${face.weight}`,
    `font-size: ${style.fontSize}px`,
    style.letterSpacing !== undefined ? `letter-spacing: ${style.letterSpacing}px` : '',
    style.lineHeight !== undefined ? `line-height: ${style.lineHeight}px` : '',
    style.textTransform ? `text-transform: ${style.textTransform}` : '',
    style.fontVariant?.includes('tabular-nums') ? 'font-variant-numeric: tabular-nums' : '',
  ].filter(Boolean);
  return `.t-${kebab(name)} { ${rules.join('; ')}; }`;
}

const px = (group: Record<string, number>, prefix: string) =>
  Object.entries(group).map(([k, v]) => `--${prefix}-${kebab(k)}: ${v}px;`);

export function tokenCss(): string {
  const vars = [
    ...Object.entries(colors).map(([k, v]) => `--c-${kebab(k)}: ${v};`),
    ...px(space, 's'),
    ...px(radius, 'r'),
    ...px(size, 'z'),
    ...Object.entries(desktop).map(
      ([k, v]) => `--d-${kebab(k)}: ${typeof v === 'number' ? `${v}px` : v};`,
    ),
    ...Object.entries(opacity).map(([k, v]) => `--o-${kebab(k)}: ${v};`),
    `--font-text: "${fontFace(fonts.regular).family}", ${FALLBACK};`,
    `--font-number: "${fontFace(fonts.numMedium).family}", ${FALLBACK};`,
  ];
  const classes = Object.entries(type).map(([name, style]) => textClass(name, style as TextStyle));
  return `:root {\n  ${vars.join('\n  ')}\n}\n${classes.join('\n')}\n`;
}

/** Adds the token stylesheet to the page once (before the app's own CSS rules apply). */
export function installTokens(): void {
  if (document.getElementById('design-tokens')) return;
  const style = document.createElement('style');
  style.id = 'design-tokens';
  style.textContent = tokenCss();
  document.head.prepend(style);
}
