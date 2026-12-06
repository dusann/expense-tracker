# Design — Personal Expense Tracker

Modern, minimal, one accent. Dark green is the only brand colour; category colours are the only other
colours in the UI. Big numbers, lots of white space, flat surfaces with hairline borders.

- Screenshots: `design/screenshots/` (390 × 844 pt phone, rendered @2x). Match these.
- Source markup with exact values: `design/screens/*.dc.html` (inline styles).
- Live, editable canvas: https://claude.ai/artifact/6VpsHRjSxMkFP2NWGQnVhg
- Tokens as code: `design/tokens.ts`.

## Principles
1. **The amount is the hero.** Totals and the amount being typed are the largest things on screen, in DM Sans with tabular figures.
2. **One action per screen.** Add expense is the round + raised in the middle of the tab bar, on every tab (changed from Home's footer button at the user's request); sheets have one primary button (Save / Export and share).
3. **Colour means category.** Brand green for actions and selection; group colours only on dots, chips and chart segments.
4. **Nothing in the way of speed.** No confirmation dialogs for add/delete — use Undo toasts instead.

## Colour tokens

| Token | Value | Use |
| --- | --- | --- |
| `bg` | `#F6F7F6` | Screen background |
| `surface` | `#FFFFFF` | Cards, sheets, tab bar |
| `border` | `#E5E8E6` | Card and input borders (1 px) |
| `divider` | `#EEF1EF` | Row separators inside cards |
| `segmentedBg` | `#ECEFED` | Segmented control track |
| `text` | `#17201B` | Primary text |
| `textSecondary` | `#5F6B66` | Labels, meta text (≥ 4.5:1 on white and bg) |
| `textDisabled` | `#9AA39F` | Disabled chevrons, dashed outlines |
| `primary` | `#166534` | Primary buttons, keypad accent, switches |
| `onPrimary` | `#FFFFFF` | Text on primary |
| `primaryText` | `#14532D` | Links, active tab, highlighted chart bar, selected % text |
| `primaryPressed` | `#0F3D22` | Pressed links, text on selected chips |
| `accent` | `#1F7A4A` | Selected chip/row border (1.5 px), focus, text caret |
| `selectedTint` | `#EAF4EE` | Selected chip background |
| `selectedTintSoft` | `#F3F9F5` | Selected radio row background |
| `chartMuted` | `#9FD3B4` | Non-highlighted bars |
| `track` | `#EFF2F0` | Donut track |
| `neutralTint` | `#F0F2F1` | Neutral icon tiles, "Paused" tag |
| `recurringTint` | `#F1EDFB` | Recurring icon tiles, "Varies" tag background |
| `recurringIcon` | `#5B3FB8` | Icons on recurring tiles |
| `recurringTagText` | `#4A2F9E` | "Varies" tag text |
| `destructiveBg` | `#17201B` | Swipe-to-delete action background |
| `overlay` | `rgba(10,20,15,0.45)` | Scrim behind sheets |
| `grabber` | `#D6DBD8` | Sheet grabber |

**Group colours** (dots, chips, donut segments; subcategories inherit):
Recurring Expenses `#7C5CD6` · Going Out `#F08C3A` · Food/Home `#2F9E5B` · Stuff/Gifts `#E05297` · Trips `#14A3B8` · Other `#A3ACA8` · Uncategorized = grey outline dot `#9AA39F`.

## Typography
- **Poppins** 400 / 500 / 600 for UI text. **DM Sans** 500–700 with tabular figures (`fontVariant: ['tabular-nums']`) for every amount, percentage and date number.

| Style | Font | Size / weight | Notes |
| --- | --- | --- | --- |
| `hero` | DM Sans | 60 / 600 | letterSpacing −2.1 (−0.035em), lineHeight 1.02 — Home total |
| `amountInput` | DM Sans | 56 / 600 | Add sheet amount |
| `kpi` | DM Sans | 32 / 600 | History average, recurring total |
| `donutCenter` | DM Sans | 30 / 600 | |
| `title` | Poppins | 28 / 600 | letterSpacing −0.56 — screen titles |
| `sheetTitle` | Poppins | 17 / 600 | |
| `rowTitle` | Poppins | 15 / 500 | List rows (600 for group headers) |
| `rowAmount` | DM Sans | 16 / 600 | Right-aligned amounts |
| `body` | Poppins | 14 / 400–500 | Chips, buttons secondary text |
| `meta` | Poppins | 13 / 400 | Note · time, descriptions |
| `label` | Poppins | 12 / 500 | UPPERCASE, letterSpacing +0.96 (0.08em) — section labels |
| `tab` | Poppins | 11 / 500 (600 active) | Tab bar labels |
| `currency` | Poppins | 18 / 500, textSecondary | "RSD" next to big amounts |

## Spacing, radius, elevation
- 4-pt grid. Screen horizontal padding **24**. Top safe-area padding **56** (48 on pushed screens). Gap between blocks **20**. Row padding **12 × 20**. Card internal padding **20**.
- Radius: input **4** · segmented item **8** · segmented track **10** · card / button / icon tile **12** (tiles 8–10) · sheet top **20** · chips and tags **999**.
- Elevation: only the active segment uses a shadow (`0 1 2 rgba(11,11,20,.06)`). Everything else is flat with a 1 px border.

## Components
- **Primary button** — height 56, radius 12, `primary` fill, 16/600 white label, optional leading icon 20–22.
- **Secondary button** — height 52, radius 12, 1.5 px `primary` border, white fill, `primaryText` label.
- **Card** — `surface`, 1 px `border`, radius 12, no shadow.
- **List row** — 10 px group dot · title + meta (stacked) · amount right. Separator `divider` between rows. Whole row is pressable.
- **Category chip** — height 40, pill, 8 px colour dot + label. Default: white + `border`. Selected: `selectedTint` fill, 1.5 px `accent` border, `primaryPressed` 600 label. Chip rows scroll horizontally and bleed off the right edge.
- **Segmented control** — track `segmentedBg` radius 10 padding 4; items height 36; active item white, radius 8, shadow, 600.
- **Month switcher** — chevron buttons 44 × 44 either side of "November 2026" (15/500); next is `textDisabled` for the current month.
- **Bottom sheet** — radius 20 top, grabber 36 × 4, title row with close (×) button 44 × 44, scrim `overlay`.
- **Keypad** — 3 × 4 grid, gap 8, keys height 56, radius 12, `bg` fill, DM Sans 26/500; keys 1–9, decimal comma, 0, backspace icon.
- **Tab bar** — white, top border, 4 items (Home, Dashboard, Entries, Settings), icon 22 stroke 1.5 + label; active `primaryText`.
- **Tags** — height 24–26, pill, 12/600: "Varies" (`recurringTint` / `recurringTagText`), "Paused" (`neutralTint` / `textSecondary`).
- **Scan button** (F12, no mockup) — 52 round, `surface` fill, 1 px `border`, `floating` shadow, camera icon in `primaryText`; floats bottom-right (`screenX` from the edge, `md` above the tab bar) on every tab. Screens add its height to their bottom padding so the last row stays reachable.
- **Icons** — Lucide-style outline, stroke 1.5, `currentColor`. Never emoji. (lucide-react-native is a good fit.)

## Screens

| # | Screen | Screenshot | Key points |
| --- | --- | --- | --- |
| 1 | Home | `01-home.png` | ♥ Support circle (opens the Support sheet: IPS QR + account, F13) · Account circle (placeholder), right-aligned row → month switcher below → label "SPENT THIS MONTH" → hero total + RSD → white pills: vs. last month, vs. 12-month average → budget line ("62% of budget · 45.000 left" over a white-track progress bar, red when over; or a "Set a monthly budget" link), all centred in a soft mint card (`selectedTint`, min height 170; changed from the mockup at the user's request) → recurring bar (only while entries need an amount) → Recent card (4 rows, "See all") → tab bar with the round + Add button in the middle |
| 2 | Add expense | `02-add-expense.png` | Sheet over scrim; amount 56 with caret; group chips; Note + Date fields side by side; Save; keypad at the bottom |
| 3 | Dashboard · Month | `03-dashboard-month.png` | Segmented control; month switcher; donut (200, stroke 22, 3 pt gaps) with total; group list + Sum row (1.5 px top rule); daily bars card (scrolls) |
| 4 | Dashboard · History | `04-dashboard-history.png` | period pill ("2026" / "All time", replaced "LAST 12 MONTHS" at the user's request) + category filter pill; average KPI; 12 bars, current month dark, dashed average line labelled "avg"; month list with change |
| 5 | Entries | `05-entries.png` | Title; filter chips; day sections ("TODAY · 3.940 RSD"); one row shown mid-swipe with the Delete action |
| 6 | Settings | `06-settings.png` | Sections: Categories (Manage categories, Recurring expenses), Preferences (Currency, Month starts on, Language, Receipt category), Data (Export, Back up, Restore); rows 56 high with icon, label, value, chevron |
| 7 | Export to Excel | `07-export-excel.png` | Sheet; Period radio cards; "The workbook includes" box; file name; Export and share |
| 8 | Recurring expenses | `08-recurring-expenses.png` | Back to Settings; monthly total card; one card grouped by category (icon tile, name, subtotal; items indented); Varies/Paused tags; Add recurring expense |
| 9 | New recurring expense | `09-add-recurring.png` | Name; Fixed amount / Varies segmented + amount; Group chips; Category chips; "Also add to November" switch; Save |

| – | Scan receipt (F12, no mockup) | – | Full-screen camera; a square frame (3 px white border) as wide as the screen less 16 pt a side, at most 60% of its height; close (×) and torch top; hint or error under the frame in white; "Enter manually" at the bottom. After a misread or 8 s without a read, the hint shows tips and a primary "Take a photo" (camera icon) sits above "Enter manually"; "Reading the receipt…" while it reads. Without permission: title, one line, Allow camera / Open settings. A good QR is saved at once and shows the success screen below |
| – | Scan success screen (F12/F14, layout B2, no mockup) | – | After a scan (widget or camera button) the camera gives way to a white screen. Centred vertically (scrolls if needed): a 72 round `primary` badge with a white check, "Receipt added" (body, secondary), the amount (`amountInput` 56, shrinks to fit, + currency in `currency` 18 secondary), the date; then a pill category button (44 high, `selectedTint` fill, `primary` border: group dot, name in `primaryText`, chevron down) that opens the group list (OptionSheet, Uncategorized first), and the group's month total under it (meta, secondary). Bottom: Edit · Undo as text buttons, "Scan another receipt" (outline, scan icon), then the exits: from the widget "Open app" (primary, house) and "Close" (dark primary: `text` fill, X) side by side; from the app one full-width "Back to app" (primary, back arrow). Duplicate: the red "already added" line with Open, and the same bottom |
| – | Home-screen widgets (F14, Android, no mockup) | – | 1×1 round tiles that match the in-app buttons: Quick add = `primary` circle with a white +; Scan receipt = white circle with a `border` ring and a `primaryText` camera |

Sample amounts in the mockups are illustrative; the Dashboard Sum (130.200) equals the Home total.

## Interaction notes
- Add flow: the keypad is always visible, no system keyboard for the amount. Save is enabled once amount > 0.
- Toasts: bottom, above the tab bar, 5 s, one action ("Undo").
- Sheets close on swipe down, scrim tap or ×; unsaved amounts are discarded without asking.
- Motion: 180–240 ms ease-out fades/slides; no bounce.
