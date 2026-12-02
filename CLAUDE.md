# Expense Tracker — project guide for Claude Code

A personal, offline expense tracker built with React Native (Expo SDK 58, TypeScript).
One user. Runs on **Android, iOS and web** from one codebase (Android is the primary device).
Adding an expense must take under 5 seconds. See also `AGENTS.md` (Expo's own guidance for this SDK).

## Read these first

| File                       | What it is                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `docs/REQUIREMENTS.md`     | Source of truth for features, data model, business rules and the Excel export       |
| `docs/PLAN.md`             | Milestones and tasks. Tick `[x]` as you finish tasks — this is the progress tracker |
| `docs/DESIGN.md`           | Design system (colours, type, spacing, components) and screen-by-screen notes       |
| `design/screenshots/*.png` | Visual reference for every screen. Match these                                      |
| `design/screens/*.dc.html` | The mockups' source markup — exact colours, sizes and copy in inline styles         |
| `design/tokens.ts`         | Original theme tokens (already copied to `src/theme/tokens.ts`)                     |
| `design/seed-data.json`    | Default category groups, subcategories, colours and recurring expenses              |

If a requirement is unclear or the docs disagree, stop and ask instead of guessing.
Do not add features that are not in `docs/REQUIREMENTS.md` without asking.

## Stack

- Expo SDK 58 (managed workflow, CNG — never edit `ios/` or `android/`) + TypeScript (strict), Expo Router
  (routes in `src/app/`; tabs use `expo-router/js-tabs` with our own `TabBar` so all platforms look the same)
- Poppins + DM Sans via `@expo-google-fonts/*`; Lucide icons via `lucide-react-native`
- react-native-web for the browser build. `web.output: "static"` because only the route handler sends
  Expo Router's `headers` (COOP/COEP, needed by SQLite on web); all data work runs client-side in effects.
  Don't add `src/app/+html.tsx`: a custom HTML shell stops Expo injecting the bundle script (blank
  page). The tab title is set with `expo-router/head` in `src/app/_layout.tsx`.
- expo-sqlite + Drizzle ORM (migrations, live queries)
- Zustand (`src/store/ui.ts`) for small UI state: selected month, toast, measured tab bar/footer heights
- Charts are our own components on react-native-svg / Views (`Donut`, `BarChart`): exact design control,
  same on web, no chart library. (The kit suggested react-native-gifted-charts; not used.)
- Swipe gestures use React Native's `PanResponder` (`Sheet`, `SwipeToDelete`): same on iOS, Android
  and web. Reanimated, Worklets and Gesture Handler are not installed (they broke Jest and added
  native weight to the APK); Expo Router treats them as optional. Don't add them back.
- Sheets are **modal routes** (`presentation: 'transparentModal'`) rendering `src/components/Sheet.tsx`
  (scrim, grabber swipe via PanResponder, ×). Not @gorhom/bottom-sheet: routes give edit mode via
  params (`/add?id=…`) and behave the same on web.
- Animations use React Native's `Animated` (`src/hooks/useEnterAnimation.ts`). Don't import
  react-native-reanimated in app code: its Jest mock is broken in this SDK, so it breaks screen tests.
- @react-native-community/datetimepicker on iOS/Android; `<input type="datetime-local">` on web
  (`src/components/DateField.*.tsx`)
- Excel export: `src/export/workbook.ts` (pure layout, every total a formula + cached value) →
  `xlsx.ts` (xlsx-js-style; fflate post-processes the zip to freeze header rows, which the library
  can't do) → `src/lib/shareFile.ts` (expo-file-system + expo-sharing; `.web.ts` downloads).
  `metro.config.js` stubs xlsx-js-style's 470 KB codepage table (not needed for .xlsx).
- expo-crypto (UUIDs), date-fns
- Jest + React Native Testing Library

## Commands

```bash
npx expo install <pkg>    # add dependencies (picks SDK-compatible versions) — never plain npm install <pkg>
npm start                 # dev server; press a / i / w for Android / iOS / web
npm run web               # web only
npm test                  # unit tests (jest-expo)
npm run typecheck         # tsc --noEmit
npm run lint              # ESLint + Prettier (expo lint)
npm run db:generate       # after changing src/db/schema.ts: new migration in drizzle/
npm run build:web         # static web build into dist/
npm run preview:web       # build + serve dist/ locally with Cloudflare's server (wrangler dev)
npm run deploy:web        # build + deploy to Cloudflare Workers (wrangler.jsonc; run `npx wrangler login` once)
npx expo run:android      # local dev build (needed once native modules beyond Expo Go are added)
npx eas-cli build -p android --profile preview   # installable APK (eas.json)
npx eas-cli workflow:run .eas/workflows/build-android.yml   # same APK after typecheck/lint/tests (also on v* tags)
```

After every task: run typecheck, lint and tests; all must pass before ticking a task.

## Hard rules

- **Money is an integer in minor units** (1 RSD = 100 para). Never use floats for amounts. Convert only for display.
- **React Compiler is on** (app and Jest). It assumes functions are pure, so never cache a database
  read inside a compiled hook or component yourself; go through `useDbQuery` (which opts out with
  `'use no memo'`). Jest compiles with the compiler too, so router tests catch stale-data bugs.
- **Screens read data with `useDbQuery((db) => …)`**; every repository write calls
  `notifyDataChanged()` (src/db/changes.ts) so open screens refresh. New write functions must too.
- **Totals come from SQL `SUM`** over `expenses` where `deleted_at IS NULL AND status = 'confirmed'`. Never cache totals.
- **Months respect `month_start_day`** (setting, default 1). All month grouping goes through one helper in `src/lib/dates.ts`.
- **Offline only.** No network calls, no analytics or tracking SDKs. Data stays on the device.
- **Soft delete** (`deleted_at`) so Undo works; purge after 30 days.
- **Schema changes only through new Drizzle migrations** (`npm run db:generate`), never edit an applied one:
  installed apps upgrade by running the new migrations on start. Bump the backup `format` when tables change
  and keep restoring older formats.
- **Recurring generation is idempotent**: guarded by the unique index on `(recurring_id, recurring_month)`.
- **No hard-coded colours or sizes in components** — use `src/theme/tokens.ts`. Category colours come from the group's `color`.
- Format numbers with `Intl.NumberFormat('sr-RS')` (e.g. 130.200) and dates with the device locale.
- **Every feature must work on Android, iOS and web.** When a platform needs different code, split it with
  platform files (`thing.ts` + `thing.web.ts`, same exported API) — see `src/components/AppFrame*.tsx`.
  Known seams: SQLite on web runs as WASM in a worker and needs cross-origin isolation — the COOP/COEP
  headers (`require-corp`, so Safari isolates too) are set in `app.json` (expo-router plugin) and
  `metro.config.js`, and for Cloudflare in `public/_headers` (copied into `dist/`). The database file opens
  in one browser tab at a time; a second tab shows "Already open in another tab" (`src/db/openError.ts`)
  with a "Use here" button that moves it (`src/db/tabHandover.web.ts`: BroadcastChannel; the old tab
  reloads into a released state, which frees the file lock). The database opens asynchronously at startup; after that use `getDb()` (sync) from
  `src/db/client.ts`. Never open it at import time.
  file export (share sheet on native, browser download on web), haptics (no-op on web).
- Accessibility: real buttons, `accessibilityLabel` on icon-only buttons, tap targets ≥ 44 pt, text contrast ≥ 4.5:1.

## Folder structure (target)

Generated migrations live in `drizzle/` (never edit by hand). Only route files live in `src/app/`; everything else sits next to it in `src/`. Import with `@/…`.

```
src/
  app/
    _layout.tsx               Root: fonts, splash, safe-area provider, AppFrame
    (tabs)/_layout.tsx        Tabs with the custom TabBar
    (tabs)/index.tsx          Home
    (tabs)/dashboard.tsx      Dashboard (Month | History toggle)
    (tabs)/entries.tsx        Entries
    (tabs)/settings.tsx       Settings
    add.tsx                   Add / edit expense sheet (modal)
    export.tsx                Export to Excel sheet (modal)
    budget.tsx                Monthly budget sheet (modal; ?month=)
    trips/index.tsx, trips/[id].tsx (pushed), trips/edit.tsx (sheet)   F9 trips
    recurring/index.tsx       Recurring expenses (template), pushed over the tabs (no tab bar)
    recurring/edit.tsx        New / edit recurring expense sheet (modal; ?id= edits)
    categories/index.tsx      Manage categories (pushed), categories/edit.tsx (sheet)
    export.tsx                Export to Excel sheet (modal)
  db/          schema.ts, client.ts (getDb), repository.ts (sync), recurring.ts, categories.ts, budgets.ts, backup.ts,
               export.ts, seed.ts, useDatabaseReady.ts,
               test-db.ts (sql.js in-memory DB with the real migrations, for tests)
  domain/      recurring.ts (monthly generation), aggregates.ts
  export/      workbook.ts (pure builder, tested with a formula evaluator), xlsx.ts, period.ts, exportWorkbook.ts
  hooks/       useDbQuery (re-runs a repository read after any write), useEnterAnimation,
               useHardwareKeys (+ .web: physical keyboard on web)
  components/  AppFrame (+ .web), Screen, TabBar, AmountText, CategoryChip, ListRow, Card, SegmentedControl, Keypad…
  store/       ui.ts (Zustand)
  theme/       tokens.ts, fonts.ts
  lib/         money.ts, dates.ts
```

## Dev data (web)

In a dev build on web, the browser console has `__expenseTracker` (`src/dev/devHandle.ts`): `getDb()`,
`schema`, `notifyDataChanged()` and every repository function. Insert generated data in batches
(`getDb().insert(schema.expenses).values(rows).run()`), then call `notifyDataChanged()`. Thousands of
single sync calls in one loop exhaust the SharedArrayBuffer memory expo-sqlite uses on web, and one sync
result is capped at ~1 MB on web: read anything unbounded with `readInChunks` (src/db/chunked.ts).

## Workflow

- Work one milestone at a time, in order (see `docs/PLAN.md`). Use `/next-milestone` to pick up the next one.
- Before coding a milestone, list the tasks and your approach in a few lines.
- Pure logic (money, dates, aggregates, recurring generation, workbook builder) gets unit tests first.
  Database tests use `createTestDb()` from `src/db/test-db.ts`; screen tests mock `@/db/client`'s `getDb`
  with one (see `src/components/__tests__/TabBar.test.tsx`).
- When a screen is done, compare it with its screenshot (`/check-design <screen>`).
- Keep commits small, one task per commit, message in the imperative ("Add recurring generation").
