// Theme tokens for the Expense Tracker. Copy to src/theme/tokens.ts.
// Values match design/screenshots and docs/DESIGN.md.

export const colors = {
  bg: '#F6F7F6',
  surface: '#FFFFFF',
  border: '#E5E8E6',
  divider: '#EEF1EF',
  segmentedBg: '#ECEFED',
  text: '#17201B',
  textSecondary: '#5F6B66',
  textDisabled: '#9AA39F',
  primary: '#166534',
  onPrimary: '#FFFFFF',
  primaryText: '#14532D',
  primaryPressed: '#0F3D22',
  accent: '#1F7A4A',
  selectedTint: '#EAF4EE',
  selectedTintSoft: '#F3F9F5',
  chartMuted: '#9FD3B4',
  track: '#EFF2F0',
  neutralTint: '#F0F2F1',
  recurringTint: '#F1EDFB',
  recurringIcon: '#5B3FB8',
  recurringTagText: '#4A2F9E',
  destructiveBg: '#17201B',
  overlay: 'rgba(10, 20, 15, 0.45)',
  grabber: '#D6DBD8',
} as const;

/** Default group colours; stored on the group row in the DB, these are the seeds. */
export const groupColors = {
  recurring: '#7C5CD6',
  goingOut: '#F08C3A',
  foodHome: '#2F9E5B',
  stuffGifts: '#E05297',
  trips: '#14A3B8',
  other: '#A3ACA8',
  uncategorized: '#9AA39F', // drawn as an outline dot
} as const;

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  numMedium: 'DMSans_500Medium',
  numSemibold: 'DMSans_600SemiBold',
  numBold: 'DMSans_700Bold',
} as const;

const tabular = { fontVariant: ['tabular-nums'] as ('tabular-nums')[] };

export const type = {
  hero: { fontFamily: fonts.numSemibold, fontSize: 60, letterSpacing: -2.1, lineHeight: 62, ...tabular },
  amountInput: { fontFamily: fonts.numSemibold, fontSize: 56, letterSpacing: -1.96, lineHeight: 60, ...tabular },
  kpi: { fontFamily: fonts.numSemibold, fontSize: 32, letterSpacing: -0.96, ...tabular },
  donutCenter: { fontFamily: fonts.numSemibold, fontSize: 30, letterSpacing: -0.9, ...tabular },
  title: { fontFamily: fonts.semibold, fontSize: 28, letterSpacing: -0.56, lineHeight: 34 },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: 17 },
  rowTitle: { fontFamily: fonts.medium, fontSize: 15 },
  rowTitleStrong: { fontFamily: fonts.semibold, fontSize: 15 },
  rowAmount: { fontFamily: fonts.numSemibold, fontSize: 16, ...tabular },
  body: { fontFamily: fonts.medium, fontSize: 14 },
  meta: { fontFamily: fonts.regular, fontSize: 13 },
  label: { fontFamily: fonts.medium, fontSize: 12, letterSpacing: 0.96, textTransform: 'uppercase' as const },
  tab: { fontFamily: fonts.medium, fontSize: 11 },
  currency: { fontFamily: fonts.medium, fontSize: 18 },
  keypad: { fontFamily: fonts.numMedium, fontSize: 26, ...tabular },
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  screenX: 24,
  safeTop: 56,
  rowY: 12,
  rowX: 20,
} as const;

export const radius = {
  input: 4,
  segmentItem: 8,
  tile: 10,
  segmentTrack: 10,
  card: 12,
  button: 12,
  sheet: 20,
  pill: 999,
} as const;

export const size = {
  buttonPrimary: 56,
  buttonSecondary: 52,
  chip: 40,
  segment: 36,
  keypadKey: 56,
  touch: 44,
  groupDot: 10,
  chipDot: 8,
  icon: 22,
} as const;

export const shadow = {
  segmentActive: {
    shadowColor: '#0B0B14',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
} as const;
