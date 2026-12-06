# Plan — Personal Expense Tracker

Milestones with checklists; this file is the progress tracker. Tick `[x]` when a task is done and
typecheck, lint and tests pass. Requirement references (F1…F8, §n) point to `docs/REQUIREMENTS.md`.
Tasks marked **(you)** need a person: a real phone, an account, or a decision.

Revised 30 Nov 2026 after M4: M0's open tasks moved to M6/M8, a device checkpoint (D1) added before M5,
and M5–M8 expanded with what M0–M4 taught us. Remaining estimate: about 8 focused days.

## Status (30 Nov 2026)

| Milestone | State | Verified on |
| --- | --- | --- |
| M0 Setup | Done (two tasks moved) | Web, Jest |
| M1 Data layer | Done | Jest (sql.js with the real migrations) |
| M2 Quick add + Home | Done | Web (phone size), Jest router tests |
| M3 Entries | Done | Web, Jest router tests |
| M4 Dashboard + history | Done | Web with a year of generated data, Jest router tests |
| D1 Device checkpoint | Waiting on phone checks (you) | — |
| M5 Recurring expenses | Done | Web, Jest router tests |
| M6 Excel export | Done (Excel check: you) | Web download, Jest incl. formula evaluation |
| M7 Settings | Done | Web, Jest incl. backup round trip |
| M7b Trips | Done | Web, Jest |
| M8 Polish | Done except phone checks + APK (you) | Web at 10,000 entries, Jest |
| M9 Monorepo + desktop web | Done except deploy (you) | Web at 1440 and 760 px, `wrangler dev`, Vitest, Jest |
| M10 Language (F11) | Done except wording review (you) | Web in Serbian, Jest, Vitest |

- 140 tests, including router-level tests per screen, compiled with the React Compiler like the app.
  iOS and Android JavaScript bundles build. **Nothing has run on a real device yet**, and the primary
  target is an Android phone.
- Repository: github.com/dusann/expense-tracker (`origin`, branch `main`). Baseline commit covers M0–M4.
- Stack changes from the kit (own sheet instead of @gorhom/bottom-sheet, own charts instead of
  gifted-charts, no Reanimated in app code, PanResponder gestures) are recorded in `CLAUDE.md`.
- This Mac has no Xcode or Android SDK: native checks run on your phone with Expo Go, and the
  release APK comes from an EAS cloud build.

## M0 · Setup (0.5 day)
- [x] Create Expo app (TypeScript strict, Expo Router) with tabs: Home, Dashboard, Entries, Settings
- [x] ESLint, Prettier, Jest + React Native Testing Library; `npm test`, `npm run lint` scripts
- [x] Copy `design/tokens.ts` to `src/theme/tokens.ts`; load Poppins + DM Sans with expo-font
- [x] Web build (`npm run web`, `npm run build:web`) with the phone layout centred on wide screens

Moved: the xlsx spike is now the first task of M6 (nothing needs it earlier). The development build
moved to M8: every native module used so far ships in Expo Go, so a custom build is only needed for
the release APK.

**Done when:** the app runs with four tabs in the right fonts.

## M1 · Data layer (1 day)
- [x] Drizzle schema + first migration for §4 (categories, recurring_expenses, expenses, settings)
- [x] `src/lib/money.ts` (parse keypad input → minor units, format sr-RS) with tests
- [x] `src/lib/dates.ts` (period key, period range with month_start_day) with tests incl. day 28/31 edge cases
- [x] Repository: add / update / soft delete / undo / list by period / group totals / daily totals
- [x] Seed from `design/seed-data.json` on first launch
- [x] Unit tests for totals (excludes deleted and needs_amount; groups include subcategories)

**Done when:** tests prove totals for a seeded month match hand-calculated values.

## M2 · Quick add + Home (1.5 days) — first version worth using daily (F1, F2)
- [x] Add sheet: amount display, custom keypad, group chips (last used first), note, date picker, Save
- [x] Save toast with Undo
- [x] Home: month total, comparison with last month, month switcher, latest 4 entries, Add button
- [x] Edit mode for an existing entry (opened from a row)

**Done when:** launch → saved 1.250 RSD expense in ≤ 5 s; screens match `01-home.png`, `02-add-expense.png`.
(The 5-second check on a phone is part of D1.)

## M3 · Entries (1 day) (F3)
- [x] List grouped by day with day totals, newest first
- [x] Group filter chips; swipe to delete + Undo; tap to edit

**Done when:** matches `05-entries.png`; delete + undo restores the row and totals.

## M4 · Dashboard + history (2 days) (F4, F7)
- [x] Month view: donut by group, group list with % and Sum row, tap group → filtered Entries
- [x] Daily spending bars with average per day
- [x] History view: 12-month bars, average line, month list with change vs. previous, group filter
- [x] Month | History segmented control

**Done when:** matches `03-dashboard-month.png` and `04-dashboard-history.png`; Sum equals Home total.

## D1 · Baseline commit + device checkpoint (0.5 day)
Android is the main target, and everything so far has only been verified on web and in Jest.
Catch platform problems now, before M5–M8 build on top of them.

- [x] Commit the M0–M4 baseline (one commit, since there's no history to split) and push to `origin` (github.com/dusann/expense-tracker); commit per task from here on
- [ ] **(you)** Android, Expo Go: the app starts, fonts load, and Home shows 0 RSD after first launch; data survives an app restart
- [ ] **(you)** F1 timing on the phone: launch → saved 1.250 RSD in ≤ 5 s (M2's "done when")
- [ ] **(you)** Number and date formats on the phone's JavaScript engine (Hermes), whose Intl support differs from Node and browsers: `130.200`, `1.250,50`, "Today, 14:32", "Sat, 28 Nov", month letters on History
- [ ] **(you)** Add sheet with the system keyboard open for Note: Save and the amount stay usable (Android resizes the window; iOS overlays it)
- [ ] **(you)** Date picker: Android shows a date dialog, then a time dialog; iOS shows the spinner sheet
- [ ] **(you)** Recurring (M5): set the phone's date to next month and reopen the app; the month's items appear once, with no duplicates on a second reopen
- [ ] **(you)** Excel export on the phone (M6): Settings → Export to Excel → share sheet opens with the .xlsx; it opens in Excel or Numbers
- [ ] **(you)** Backup on the phone (M7): Back up to file → save it; Restore from backup → pick it → data matches
- [ ] **(you)** Swipe-to-delete on touch inside the scrolling Entries list (only tested with synthetic mouse events so far); vertical scrolling still works
- [ ] **(you)** Sheet: Android back button and grabber swipe close it; toast sits above Add expense and the tab bar with real safe areas
- [ ] Fix what fails; note anything deferred in the polish backlog below

**Done when:** the M2–M4 "Done when" checks pass on the phone.

## M5 · Recurring expenses (2 days) (F8, §5)
- [x] Settings screen (`06-settings.png`) with section and row components; only rows whose feature exists are shown (Recurring expenses first, the rest added as M6/M7 land)
- [x] `src/domain/recurring.ts` (pure) + tests: given the template, `last_generated_month` and the current period, which (item, period) pairs to insert. Cover first launch (current period only), rerun, back-fill (at most 12), paused items, varies items (0 + `needs_amount`), year boundary, month-start-day change
- [x] Repository: template add / edit / pause / delete; `generateRecurring` in one transaction with batched `INSERT OR IGNORE` (web memory limit, see `CLAUDE.md`); `last_generated_month`; template list grouped by category with subtotals and the monthly total
- [x] Deleting a template keeps its generated entries and unlinks them (`recurring_id` → NULL; otherwise the foreign key blocks the delete) — see Q2
- [x] Run generation on app start (after migrations and seed) and on return to foreground (AppState; on web, tab visibility)
- [x] Recurring expenses screen (`08`) as a pushed route with a "‹ Settings" back link. Single-item categories show only the category row; Varies/Paused tags; secondary outline button (new component); the summary says "on day N" when the month starts on N ≠ 1 (the mockup hard-codes "the 1st")
- [x] New / edit sheet (`09`): name, Fixed amount | Varies + amount field and hint, group chips → category chips (hidden when the group has no subcategories; then the category is the group), "Also add to <month>" checkbox (screenshot shows a checkbox; DESIGN.md says switch), Save. Edit mode adds Pause and Delete (not in the mockups) — see Q6
- [x] Home recurring hint (replaced the `01` card at the user's request): one line "N recurring need an amount" under the total while something is missing → sheet listing them (`recurring/pending`). Filling in a `needs_amount` entry confirms it (repository already does)
- [x] Router tests: a simulated month change generates exactly once; card visibility states; add/edit/pause/delete flows

**Done when:** matches `08-recurring-expenses.png`, `09-add-recurring.png`; **(you)** changing the phone's date to the next month generates entries exactly once.
(Done 30 Nov 2026 on web + Jest; exactly-once is covered by repository tests. The phone date check is part of D1.
Added beyond the mockups: needs-amount rows inside the Home card, Undo for deleting a template.)

## M6 · Excel export (2 days) (F6, §6)
- [x] Spike first (moved from M0): xlsx-js-style writes a styled 3-sheet file under Hermes (Expo Go) and on web; **(you)** it opens in Excel. If it fails, switch to ExcelJS before going further
- [x] `src/export/workbook.ts`: pure builder → sheet data, with tests that check every SUM/SUMIFS range and the Monthly matrix totals
- [x] Summary (groups + subcategories, planned vs actual for Recurring from the M5 templates, Sum row), Monthly matrix, Entries with AutoFilter
- [x] Formats: header fill, frozen rows, widths, number/date/% formats
- [x] Output per platform: native writes with expo-file-system and opens the share sheet with expo-sharing (`share.ts`); web downloads the file (`share.web.ts`)
- [x] Export sheet (`07`) as a modal route: period radio cards, "The workbook includes" box, file name preview, Export and share. Custom range shows two date fields (not in the mockup), so DateField gets a date-only mode
- [x] Settings row "Export to Excel"
- [ ] **(you)** Verify the file in Excel, Google Sheets and Numbers

**Done when:** matches `07-export-excel.png`; editing an amount in Excel updates every total.
(Done 30 Nov 2026 on web + Jest. A formula evaluator in the tests proves every total follows an edited amount.
Spike result: xlsx-js-style can't freeze panes, so the zip is post-processed with fflate. Sample to open in
Excel: `exports/expenses_2026-10-01_2026-11-30.xlsx`, not committed.)

## M7 · Settings (2 days)
- [x] Manage categories — **no mockup in the kit** (Q1). Proposed: list grouped by group, add/rename in a sheet, recolour groups from a fixed palette, reorder with up/down buttons (accessible, works on web), archive. Names unique within a parent (repository, per §4)
- [x] Currency (Q5) and Month starts on (1–28) pickers; Settings rows show the current values; changing the month start re-groups everything
- [x] Back up to file: JSON with a format version (categories, recurring, expenses, settings); native share sheet, web download; sets `last_backup_at`
- [x] Restore from backup: pick a file (expo-document-picker on native, file input on web), validate, confirm (replaces all data), restore in one transaction with batched inserts. Round-trip test in Jest: totals identical
- [x] Backup reminder when the last backup is over 30 days old (placement not designed; proposed: a Home card like the recurring one)
- [x] Version line "Version 1.0 · Data stays on this phone"

**Done when:** matches `06-settings.png`; a backup restored on a fresh install reproduces all totals.
(Done 30 Nov 2026 on web + Jest; the round-trip test restores into a fresh install and compares every total.
Built as proposed for Q1, Q5: Manage categories from existing components, currency relabels only. The backup
reminder is a Home card; tapping it backs up. Restore is the one action with a confirmation, since it can't be undone.)

## M7b · Trips (1 day) (F9, your request 30 Nov)
- [x] F9 in REQUIREMENTS.md; `trips` table + `expenses.trip_id` migration; trip repository with tests
- [x] Add sheet: active trip tags new expenses by default (removable); edit can add/remove a trip; rows show the trip
- [x] Settings → Trips: list, start, rename, end, delete; trip screen with total, per day, by-group breakdown, entries
- [x] Home banner while a trip is active
- [x] Excel Entries sheet gets a Trip column; backup format 2 includes trips (format 1 still restores)

**Done when:** start a trip, add expenses → they're tagged by default, count in the month, and the trip screen
shows the total and breakdown; ending the trip stops the default.
(Done 30 Nov 2026 on web + Jest. Migration `0001_trips` is additive: existing data is kept on upgrade.)

## M7c · Monthly budget (F10, your request 2 Dec)
- [x] F10 in REQUIREMENTS.md; `budgets` table (migration `0002_budgets`, additive); budget repository with tests
- [x] Budget sheet; Home budget line under the pills (progress, left / over)
- [x] Backup format 3 includes budgets (formats 1 and 2 still restore)

## M8 · Polish and install (1.5 days)
- [x] App icon, adaptive icon and splash: white wallet glyph on brand green (`scripts/render-icons.js`; swap in your artwork any time, Q3)
- [x] Empty states review: first launch, empty month, empty history, empty filtered Entries (router test)
- [x] Accessibility pass: 44 pt targets (hit slop on chips, segments, filter pill), labels on every icon button, WCAG AA contrast test for all text/background pairs
- [ ] **(you)** Screen-reader pass on the phone (TalkBack / VoiceOver)
- [x] Performance with 10,000 entries on web (WASM SQLite, the slowest target): Home 3.6 ms, Dashboard 2.9 ms,
  History 12.5 ms, Entries page 12.3 ms per refresh. Found and fixed: web caps one sync result at ~1 MB, so Entries,
  export and backup now read in chunks (backup of 10,006 entries = 4.1 MB, All time export = 372 KB)
- [ ] **(you)** Cold start < 2 s and smooth scrolling on the phone
- [x] Work through the polish backlog below
- [ ] Release APK via EAS (moved from M0) — **(you)** needs your Expo account (`npx eas-cli login`); install on the phone. `eas.json` is ready: `npx eas-cli build -p android --profile preview` gives an installable APK; later builds install over it and keep the data (same signing key, migrations run on start)
- [x] Web on Cloudflare Workers (Q4, decided 1 Dec): `wrangler.jsonc` serves `dist/` as static assets, unknown paths fall back to the app. Web data lives in that browser only. (Since M9 this serves `apps/web`, not the Expo web build.)
- [ ] **(you)** `npx wrangler login`, then `npm run deploy:web` (or connect the repo in Cloudflare Workers Builds)

**Done when:** the APK is installed and used for a full day without issues.

## M9 · Monorepo + desktop web app (your request 2 Dec)
Like a multi-module build: `packages/core` (logic), `apps/mobile` (Expo, Android), `apps/web` (Vite + React).
Only the UI is written twice. Decided: npm workspaces; web stores its SQLite file (sql.js) in IndexedDB;
the Expo web build stays as a dev preview of the phone UI only.
- [x] Phase 1: move logic, schema, migrations, tests, tokens and store into `packages/core`; the Expo app into
  `apps/mobile` (database handed to core with `setDb`); EAS workflow runs the root checks
- [x] Web foundation: sql.js + IndexedDB with debounced saves, one tab at a time (Web Locks + "Use here"),
  tokens as CSS variables, sidebar layout, dialogs, toast, Overview page, quick add (N, Enter), Vitest
- [x] Web pages: History, Entries, Trips + trip detail, Recurring, Categories, Settings (export, backup/restore).
  Desktop stand-ins: a delete button per row instead of swipe, up/down buttons, "Show more" paging.
  The Excel writer loads on first export (startup download 176 KB gzipped)
- [x] Production build checked with `wrangler dev` (deep links, WASM, data survives reload)
- [ ] **(you)** deploy (`npm run deploy:web`). Data from the old Expo web build does not
  move over by itself: back it up there first, then Restore in the new app

**Done when:** every mobile feature works on the desktop web app, with tests, and all workspaces pass checks.

## M10 · Language: English and Serbian (F11, your request 2 Dec)
Decided: a Language row in Settings → Preferences (not the Home header); Serbian in Latin script; the Excel
export follows the language; category names stay as the user named them.
- [x] Core: `i18n.ts` (`useI18n`, `t`, plurals, locales), messages per area in `i18n/messages/` (TypeScript
  requires every Serbian text), `language` setting loaded at startup and after a restore, dates localised
- [x] Translate every screen of both apps; Language row in Settings; Serbian Excel export (sheets Rezime,
  Po mesecima, Unosi); translated backup and category errors
- [ ] **(you)** Read through the Serbian wording on the phone and the web, and say what sounds off

## M11 · Add an expense by scanning a receipt (F12, your request 2 Dec)
Decided: a floating camera button bottom-right (Android); read the QR's total and date only for now;
remember each shop's category; web reads a photo or the webcam.
- [x] Core: decode the fiscal receipt QR offline (`receipts/fiscalQr.ts`, MD5 check), with tests
- [x] Core data: `expenses.receipt_ref`, `receipt_shops` (migration 0003), duplicate check, backup format 4
- [x] Android: camera button, scan screen (expo-camera), add sheet filled in, duplicate banner
- [x] Web: Scan receipt dialog (photo, drop or webcam; BarcodeDetector, else jsQR loaded on demand)
- [ ] **(you)** Send 3–5 receipt photos (sharp QR, different shops) to confirm the total, date and shop
  fields against real receipts (kept out of git)
- [ ] **(you)** Try it on the phone: a new APK is needed for the camera (`npx eas-cli build -p android
  --profile preview`); Expo Go already includes it

## M12 · Home-screen widgets and receipt category (F14, F12; your request 3 Dec)
Decided: a scan saves at once on Android (widget and camera button, 6 Dec; the web keeps the dialog); a scan from an unknown shop starts in Other, changeable in
Settings; native widget code lives in a local Expo module (no edits in `android/`).
- [x] Core: receipt category setting (`receipt_category_id`, Other until chosen), editing a scanned
  expense's category teaches its shop, `addScannedReceipt`, with tests
- [x] Both apps: Settings → Receipt category; scans pre-select it
- [x] Android: quick scan (`/scan?quick=1`) saves at once, Saved panel (Done / Edit / Undo), duplicate caught
- [x] Android: the camera button saves at once too (same success screen; Back to app / × go back)
- [x] Android: success screen layout B2 (amount centred, one category button, Open app / Close at the
  bottom) and help for a receipt that won't read (tips + Take a photo)
- [x] Android: deep links open over the tabs (`unstable_settings.anchor`)
- [x] Android: widgets module `apps/mobile/modules/home-widgets` (Quick add, Scan receipt)
- [ ] **(you)** New APK (`npx eas-cli build -p android --profile preview`): add both widgets, tap +, scan a
  receipt → Receipt added → Close, scan it again → "already added", then edit it in Entries

## Polish backlog (found in M2–M4)
- ~~Category chips "Recurring" vs "Recurring Expenses"~~: rename the group in Manage categories if you prefer the short name
- ~~Entries opened from the Dashboard: selected chip off-screen~~: scrolls into view
- ~~Dashboard long group names truncate~~: wrap to two lines; amounts never wrap (min-width column)
- ~~History "avg" label on a tall bar~~: sits over the lower end bar
- ~~Toasts disappear without an exit animation~~: fade out
- Placeholders ("Optional", "e.g. Netflix") use the design's `textDisabled` grey (below 4.5:1); kept as designed

## Decisions needed (milestone in brackets)
- **Q1 [M7]** Manage categories has no mockup. Build it from the existing components as proposed in M7, or will you design it first?
- **Q2 [M5]** Deleting a recurring item: keep the entries it already created (unlinked), as proposed?
- **Q3 [M8]** App icon and splash: provide artwork, or should a simple one be made in the brand green (e.g. a Lucide wallet glyph on a green tile)?
- **Q4 [decided: Cloudflare Workers]** Web: a real deployment (hosting, persistent storage) or a development convenience only?
- **Q5 [M7]** Currency: pick from a short list (RSD, EUR, USD, …); changing it relabels amounts without converting them. OK?
- **Q6 [M5]** Recurring edit sheet: Pause as a toggle row and Delete as a header icon (like the expense sheet), as proposed?
- **Q7 [decided: tag]** Travel / vacation mode (your request, 30 Nov): while a trip is active, new expenses
  default to it; they count in the month as usual, plus a per-trip summary. Not in REQUIREMENTS.md yet. Open:
  is a trip a *category* (expenses filed under Trips → "Greece 2026"), or a *tag* next to the normal category
  (an expense is both Food/Home and Greece 2026, so the trip shows a by-category breakdown)?
