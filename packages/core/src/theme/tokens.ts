// Theme tokens for the Expense Tracker (copied from design/tokens.ts).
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
  /** Dims the camera picture around the scan frame. */
  cameraScrim: 'rgba(0, 0, 0, 0.55)',
  onCamera: '#FFFFFF',
  grabber: '#D6DBD8',
  // Toast (not in the mockups): dark surface so it stands out over cards; action in the light accent.
  toastBg: '#17201B',
  toastText: '#FFFFFF',
  toastAction: '#9FD3B4',
  onDestructive: '#FFFFFF',
  /** Inline form errors (≥ 4.5:1 on white). */
  error: '#B42318',
  /** Heart on Home's Support placeholder. */
  support: '#D64545',
} as const;

/** Colours offered when recolouring or adding a group (the seeds first; Home's blue is 7th). */
export const groupPalette = [
  '#7C5CD6',
  '#F08C3A',
  '#2F9E5B',
  '#E05297',
  '#14A3B8',
  '#A3ACA8',
  '#3E7BD9',
  '#D64545',
  '#C9A227',
  '#8A6A4F',
] as const;

/** Default group colours; stored on the group row in the DB, these are the seeds. */
export const groupColors = {
  recurring: '#7C5CD6',
  goingOut: '#F08C3A',
  food: '#2F9E5B',
  home: '#3E7BD9',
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

const tabular = { fontVariant: ['tabular-nums'] as 'tabular-nums'[] };

export const type = {
  hero: {
    fontFamily: fonts.numSemibold,
    fontSize: 60,
    letterSpacing: -2.1,
    lineHeight: 62,
    ...tabular,
  },
  amountInput: {
    fontFamily: fonts.numSemibold,
    fontSize: 56,
    letterSpacing: -1.96,
    lineHeight: 60,
    ...tabular,
  },
  kpi: { fontFamily: fonts.numSemibold, fontSize: 32, letterSpacing: -0.96, ...tabular },
  donutCenter: { fontFamily: fonts.numSemibold, fontSize: 30, letterSpacing: -0.9, ...tabular },
  title: { fontFamily: fonts.semibold, fontSize: 28, letterSpacing: -0.56, lineHeight: 34 },
  sheetTitle: { fontFamily: fonts.semibold, fontSize: 17 },
  rowTitle: { fontFamily: fonts.medium, fontSize: 15 },
  rowTitleStrong: { fontFamily: fonts.semibold, fontSize: 15 },
  rowAmount: { fontFamily: fonts.numSemibold, fontSize: 16, ...tabular },
  body: { fontFamily: fonts.medium, fontSize: 14 },
  meta: { fontFamily: fonts.regular, fontSize: 13 },
  label: {
    fontFamily: fonts.medium,
    fontSize: 12,
    letterSpacing: 0.96,
    textTransform: 'uppercase' as const,
  },
  /** Amount beside a section label ("3.940 RSD"). */
  labelAmount: { fontFamily: fonts.numMedium, fontSize: 12, ...tabular },
  /** Small numbers: percentages, chart axis labels. */
  smallNumber: { fontFamily: fonts.numMedium, fontSize: 13, ...tabular },
  axis: { fontFamily: fonts.numMedium, fontSize: 12, ...tabular },
  axisSmall: { fontFamily: fonts.numMedium, fontSize: 11, ...tabular },
  /** Bold amount on a Sum row. */
  sumAmount: { fontFamily: fonts.numBold, fontSize: 16, ...tabular },
  segment: { fontFamily: fonts.medium, fontSize: 14 },
  segmentActive: { fontFamily: fonts.semibold, fontSize: 14 },
  tag: { fontFamily: fonts.semibold, fontSize: 12 },
  small: { fontFamily: fonts.regular, fontSize: 12 },
  listItem: { fontFamily: fonts.regular, fontSize: 14 },
  smallAmount: { fontFamily: fonts.numMedium, fontSize: 14, ...tabular },
  fieldInput: { fontFamily: fonts.regular, fontSize: 16 },
  fieldAmount: { fontFamily: fonts.numSemibold, fontSize: 20, ...tabular },
  buttonSecondary: { fontFamily: fonts.semibold, fontSize: 15 },
  /** Swipe action caption ("Delete"). */
  actionLabel: { fontFamily: fonts.medium, fontSize: 12 },
  tab: { fontFamily: fonts.medium, fontSize: 11 },
  currency: { fontFamily: fonts.medium, fontSize: 18 },
  keypad: { fontFamily: fonts.numMedium, fontSize: 26, ...tabular },
  /** Text inside inputs and the date field. */
  input: { fontFamily: fonts.regular, fontSize: 15 },
  /** Small field label above inputs ("Note", "Date"). */
  fieldLabel: { fontFamily: fonts.medium, fontSize: 12 },
  button: { fontFamily: fonts.semibold, fontSize: 16 },
  /** Comparison line under the hero total. */
  comparison: { fontFamily: fonts.regular, fontSize: 14 },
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
  /** Pushed screens (with a back link) start a little higher. */
  safeTopPushed: 48,
  rowY: 12,
  rowX: 20,
} as const;

export const motion = {
  /** DESIGN.md: 180–240 ms ease-out, no bounce. */
  duration: 220,
  toastMs: 5000,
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
  iconSmall: 16,
  input: 44,
  caretWidth: 2,
  caretHeight: 44,
  grabberWidth: 36,
  grabberHeight: 4,
  donut: 200,
  donutStroke: 22,
  /** Gap between donut segments (pt along the circle). */
  donutGap: 3,
  dailyChart: 110,
  monthlyChart: 150,
  /** Right-aligned amount column in summary lists. */
  amountColumn: 76,
  /** Shortest visible bar, so zero days still show a sliver. */
  minBar: 2,
  settingsRow: 56,
  tile: 32,
  homeTile: 36,
  tag: 24,
  checkbox: 22,
  field: 48,
  /** Width of a row's revealed swipe action (Delete). */
  swipeAction: 88,
  /** Swipe distance that closes a sheet. */
  sheetDismissDistance: 120,
  /** Tooltip bubble width. */
  tooltip: 240,
  /** Home's budget progress bar. */
  budgetBar: 8,
  /** Home's month total card. */
  totalCard: 170,
  /** Round Add expense button in the tab bar (with its white ring). */
  addButton: 64,
  addIcon: 28,
  /** F12 floating Scan receipt button (bottom right, above the tab bar). */
  scanButton: 52,
  /** F13 support QR (the image has its own white quiet zone). */
  supportQr: 220,
  /** Square guide drawn over the camera where the QR code should be. */
  /** Scan receipt: the frame fills the width less this margin a side, at most this share of the height. */
  scanFrameMargin: 16,
  scanFrameMaxHeight: 0.6,
  scanFrameBorder: 3,
  /** F14 quick scan: the round check on the Saved panel, and its icon. */
  savedBadge: 72,
  savedBadgeIcon: 36,
} as const;

export const opacity = {
  disabled: 0.4,
  pressed: 0.7,
} as const;

export const shadow = {
  /** Floating buttons over content (Scan receipt). */
  floating: {
    shadowColor: '#0B0B14',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  segmentActive: {
    shadowColor: '#0B0B14',
    shadowOpacity: 0.06,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
} as const;

/** Web only: the app is a phone layout, so on wide screens it is centred at this width. */
export const layout = {
  maxContentWidth: 480,
} as const;

/** Desktop web app (apps/web): sidebar layout, wider charts, dialogs instead of sheets. */
export const desktop = {
  sidebarWidth: 248,
  contentMaxWidth: 1180,
  /** Below this window width the sidebar becomes a top bar. */
  compactBreakpoint: 900,
  pageX: 40,
  pageY: 32,
  gridGap: 20,
  dialogWidth: 520,
  dialogWideWidth: 720,
  tableRow: 52,
  donut: 210,
  dailyChart: 180,
  monthlyChart: 240,
  shadow: '0 1px 2px rgba(11, 11, 20, 0.04), 0 8px 24px rgba(11, 11, 20, 0.06)',
  dialogShadow: '0 24px 64px rgba(10, 20, 15, 0.24)',
} as const;
