# Expense Tracker — project guide for Claude Code

A personal, offline expense tracker. One user. A monorepo (npm workspaces) like a multi-module build:

| Workspace       | What it is                                                                                                                                      |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/core` | `@expense-tracker/core`: all business logic, no UI. Schema + migrations, repository, calculations, Excel workbook, backup, store, theme tokens  |
| `apps/mobile`   | `@expense-tracker/mobile`: Expo SDK 58 app (React Native, TypeScript, Expo Router). **Android** is the target; iOS config is kept but not built |
| `apps/web`      | `@expense-tracker/web`: desktop web app (Vite + React + react-router), deployed to Cloudflare Workers                                           |

**Only the UI is written twice.** Anything that is not rendering (SQL, totals, dates, money, recurring rules,
export, backup, validation) belongs in core and is imported by both apps. Adding an expense must take under
5 seconds on both. See also `apps/mobile/AGENTS.md` (Expo's own guidance for this SDK).

## Read these first

| File                       | What it is                                                                          |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `docs/REQUIREMENTS.md`     | Source of truth for features, data model, business rules and the Excel export       |
| `docs/PLAN.md`             | Milestones and tasks. Tick `[x]` as you finish tasks — this is the progress tracker |
| `docs/DESIGN.md`           | Design system (colours, type, spacing, components) and screen-by-screen notes       |
| `design/screenshots/*.png` | Visual reference for every mobile screen. Match these                               |
| `design/screens/*.dc.html` | The mockups' source markup — exact colours, sizes and copy in inline styles         |
| `design/tokens.ts`         | Original theme tokens (now `packages/core/src/theme/tokens.ts`)                     |

If a requirement is unclear or the docs disagree, stop and ask instead of guessing.
Do not add features that are not in `docs/REQUIREMENTS.md` without asking.

## Stack

**Core** (`packages/core`): TypeScript consumed as source (no build step; `exports` maps
`@expense-tracker/core/<path>` to `src/<path>.ts` and `@expense-tracker/core/migrations` to the Drizzle bundle).

- Drizzle ORM on SQLite. The database object is handed in by each app with `setDb()` (`src/db/client.ts`);
  repository functions are sync and take `db` first. Startup work (migrate, seed, purge, recurring) is
  `prepareDatabase(db)` in `src/db/startup.ts`. Default seed data: `src/db/seed-data.json`
  (categories and settings only; tests seed a sample recurring template with `seedWithSamples`, `src/db/test-seed.ts`).
- IDs: `src/lib/id.ts` (`crypto.randomUUID` by default; mobile plugs in expo-crypto).
- Zustand (`src/store/ui.ts`) for small UI state shared by both apps: selected month, toast, history filters.
- `useDbQuery` (`src/hooks`) re-runs a read after any write. Plain React, so both apps use it.
- Excel export: `src/export/workbook.ts` (pure layout, every total a formula + cached value) → `xlsx.ts`
  (xlsx-js-style; fflate post-processes the zip to freeze header rows). Each app only saves the bytes.
- Tests: Jest (node) with `createTestDb()` (`src/db/test-db.ts`: sql.js in memory with the real migrations).

**Mobile** (`apps/mobile`):

- Expo SDK 58 (managed workflow, CNG — never edit `ios/` or `android/`), Expo Router (routes in `src/app/`;
  tabs use `expo-router/js-tabs` with our own `TabBar`). The database is expo-sqlite (`src/db/open.ts`).
- Poppins + DM Sans via `@expo-google-fonts/*`; Lucide icons via `lucide-react-native`.
- Charts are our own components on react-native-svg / Views (`Donut`, `BarChart`). No chart library.
- Swipe gestures use React Native's `PanResponder` (`Sheet`, `SwipeToDelete`). Reanimated, Worklets and
  Gesture Handler are not installed (they broke Jest and added native weight to the APK). Don't add them back.
- Sheets are **modal routes** (`presentation: 'transparentModal'`) rendering `src/components/Sheet.tsx`.
- Animations use React Native's `Animated` (`src/hooks/useEnterAnimation.ts`).
- @react-native-community/datetimepicker; file export via expo-file-system + expo-sharing; receipt QR
  scanning (F12) via expo-camera (`src/app/scan.tsx`). expo-camera is patched (`patches/`, applied by the
  root `postinstall`, also on EAS) to read QR codes from ~720p frames instead of full resolution, which was
  slow; check the patch still applies when upgrading expo-camera.
- Home-screen widgets (F14) are native Android code in a local Expo module, `modules/home-widgets`
  (Kotlin `AppWidgetProvider` + `RemoteViews`, its own manifest; autolinked at prebuild). Never put widget
  code in `android/`. They open deep links: `expensetracker://add` and `expensetracker://scan?quick=1`
  (every mobile scan saves at once with core `addScannedReceipt`; `quick=1` only changes the success
  screen's top bar to Open app / × closes the app). The root layout's `unstable_settings.anchor`
  keeps a cold-started link over the tabs. Widget colours are copied from the tokens; a test compares them.
- `npm run web -w @expense-tracker/mobile` still runs the mobile UI in a browser (expo-sqlite WASM, needs the
  COOP/COEP headers in `app.json`/`metro.config.js`). It is a **dev preview of the phone UI only**; the real
  web app is `apps/web`. `metro.config.js` stubs xlsx-js-style's 470 KB codepage table.
- Jest + React Native Testing Library (jest-expo). Screen tests mock `@expense-tracker/core/db/client`'s
  `getDb` with a test database (see `src/components/__tests__/TabBar.test.tsx`).

**Web** (`apps/web`):

- Vite + React 19 + react-router, React Compiler (`@rolldown/plugin-babel` + `reactCompilerPreset`).
  Desktop layout: sidebar navigation (a phone-sized window gets the Android app's tab bar, round + and
  floating scan button instead: `hooks/useCompact.ts`; dialogs become bottom sheets), pages in `src/pages/`, native `<dialog>` modals in `src/dialogs/`
  (opened through `src/store/dialogs.ts`), keyboard first (N adds an expense, Enter saves).
- Database: sql.js (SQLite in WebAssembly) in memory, loaded from and saved to **IndexedDB**
  (`src/db/open.ts`, `fileStore.ts`): every write schedules a save of the whole file (250 ms debounce),
  hiding or leaving the tab saves at once. No COOP/COEP headers needed.
- One tab at a time (`src/db/tabLock.ts`): a Web Lock owns the database; "Use here" asks the owner over a
  BroadcastChannel to save, close and release it. `src/Boot.tsx` shows the states.
- Styling: plain CSS. `src/theme/tokens.css.ts` turns core's tokens into CSS variables (`--c-*` colours,
  `--s-*` space, `--r-*` radius, `--z-*` sizes, `--d-*` desktop sizes) and `.t-*` text classes. Shared
  styles in `src/styles/app.css`, page styles in `src/styles/<page>.css`. lucide-react icons, @fontsource fonts.
- Files: `src/lib/files.ts` (download, pick a file); export and backup reuse core and only download.
- Receipt QR (F12): `src/lib/readQr.ts` (BarcodeDetector, else jsqr loaded on demand), `ScanReceiptDialog`.
- Tests: Vitest + Testing Library (jsdom). `src/test/renderApp.tsx`: `setupDb()` and `renderApp(path)`.
- Hosting: Cloudflare Workers static assets (`apps/web/wrangler.jsonc`, SPA fallback). Data lives in that browser only.

## Commands

Run from the repo root unless noted.

```bash
npm install               # all workspaces
npm run web               # web app dev server (Vite, http://localhost:5173)
npm run mobile            # Expo dev server; press a for Android
npm test                  # every workspace's tests (core Jest, mobile Jest, web Vitest)
npm run typecheck         # tsc in every workspace
npm run lint              # ESLint + Prettier in every workspace
npm run db:generate       # after changing packages/core/src/db/schema.ts: new migration in packages/core/drizzle/
npm run build:web         # typecheck + production build into apps/web/dist/
npm run preview:web       # build + serve apps/web/dist with Cloudflare's server (wrangler dev)
npm run deploy:web        # build + deploy to Cloudflare Workers (run `npx wrangler login` once)
```

Mobile-only (in `apps/mobile`):

```bash
npx expo install <pkg>    # add mobile dependencies (SDK-compatible versions) — never plain npm install <pkg>
npx expo run:android      # local dev build
npx eas-cli build -p android --profile preview                # installable APK (eas.json)
npx eas-cli workflow:run .eas/workflows/build-android.yml     # same APK after typecheck/lint/tests
```

Add core or web dependencies with `npm install <pkg> -w @expense-tracker/core` (or `-w @expense-tracker/web`).

After every task: run typecheck, lint and tests; all must pass before ticking a task.

## Hard rules

- **Logic lives in core.** If both apps need it, it goes in `packages/core` with tests there; the apps only
  render and call it. Core never imports React Native, Expo, the DOM or an app.
- **Money is an integer in minor units** (1 RSD = 100 para). Never use floats for amounts. Convert only for display.
- **React Compiler is on** (both apps and their tests). It assumes functions are pure, so never cache a
  database read inside a compiled hook or component yourself; go through `useDbQuery` (which opts out with
  `'use no memo'`).
- **Screens read data with `useDbQuery((db) => …)`**; every repository write calls `notifyDataChanged()`
  (core `db/changes.ts`) so open screens refresh (and the web app saves). New write functions must too.
- **Totals come from SQL `SUM`** over `expenses` where `deleted_at IS NULL AND status = 'confirmed'`. Never cache totals.
- **Months respect `month_start_day`** (setting, default 1). All month grouping goes through core `lib/dates.ts`.
- **Offline only.** No network calls, no analytics or tracking SDKs. Data stays on the device / in the browser.
- **Soft delete** (`deleted_at`) so Undo works; purge after 30 days.
- **Schema changes only through new Drizzle migrations** (`npm run db:generate`), never edit an applied one:
  installed apps upgrade by running the new migrations on start. Bump the backup `format` when tables change
  and keep restoring older formats.
- **Recurring generation is idempotent**: guarded by the unique index on `(recurring_id, recurring_month)`.
- **No hard-coded colours or sizes in components** — mobile uses core's `theme/tokens.ts`, web uses the CSS
  variables generated from it. Category colours come from the group's `color`.
- **No hard-coded UI text.** Every string a user sees or hears (labels, toasts, aria/accessibility labels,
  Excel text) comes from `t('area.key')` (`const { t, locale } = useI18n()` from core `i18n.ts`), with the
  English and Serbian text in `packages/core/src/i18n/messages/<area>.ts`. Pass `locale` to every date
  formatter in components (the React Compiler memoises on arguments). User data (category, trip names, notes)
  is never translated.
- Format numbers with `Intl.NumberFormat('sr-RS')` (e.g. 130.200) in every language; dates with the
  language's locale (`localeFor`: Serbian `sr-Latn-RS`, English the device's English variant).
- The database opens asynchronously at startup; after that use `getDb()` (sync). Never open it at import time.
- Large reads: on the mobile web preview one sync result is capped at ~1 MB, so read anything unbounded with
  `readInChunks` (core `db/chunked.ts`).
- Accessibility: real buttons, labels on icon-only buttons, tap targets ≥ 44 pt, text contrast ≥ 4.5:1,
  and on web every action reachable by keyboard with a visible focus.

## Folder structure

Only route files live in `apps/mobile/src/app/`. Import within an app with `@/…`, and core with
`@expense-tracker/core/<path>`. Generated migrations live in `packages/core/drizzle/` (never edit by hand).

```
packages/core/src/
  db/        schema, client (setDb/getDb), startup, repository, recurring, categories, budgets, trips,
             receipts, backup, export, seed (+ seed-data.json), changes, chunked, test-db, test-seed
  domain/    recurring (monthly generation), aggregates, entries
  export/    workbook (pure builder, tested with a formula evaluator), xlsx, period
  receipts/  fiscalQr (offline decoder of Serbian fiscal receipt QR codes), testReceipt (test encoder)
  lib/       money, dates, keypad, currencies, id
  hooks/     useDbQuery, useSelectedPeriod
  store/     ui (Zustand)
  theme/     tokens (incl. `desktop` sizes for the web)
  dev/       devHandle (`__expenseTracker` in the browser console, dev builds)
apps/mobile/src/
  app/       (tabs)/{index,dashboard,entries,settings}, add, scan, export, budget, trips/*, recurring/*, categories/*
  components/, hooks/, db/ (open, useDatabaseReady, tabHandover.web), backup/, export/, lib/ (shareFile, pickTextFile), theme/fonts
apps/web/src/
  main.tsx, Boot.tsx (tab lock + open), App.tsx (sidebar + routes)
  pages/     Overview, History, Entries, Trips, Trip, Recurring, Categories, Settings
  dialogs/   Expense, Budget, NeedsAmount, Recurring, Category, Trip, Export, ScanReceipt (+ DialogHost)
  components/, db/ (open, fileStore, tabLock), lib/ (files, backup, exportWorkbook), store/dialogs,
  styles/ (app.css + one file per page), theme/tokens.css.ts, test/
```

## Dev data (web)

In a dev build, the browser console has `__expenseTracker` (core `dev/devHandle.ts`): `getDb()`, `schema`,
`notifyDataChanged()` and every repository function. Insert generated data in batches
(`getDb().insert(schema.expenses).values(rows).run()`), then call `notifyDataChanged()`.

## Workflow

- Work one milestone at a time, in order (see `docs/PLAN.md`). Use `/next-milestone` to pick up the next one.
- Before coding a milestone, list the tasks and your approach in a few lines.
- Pure logic (money, dates, aggregates, recurring generation, workbook builder) gets unit tests first, in core.
- A feature is done when it works in both apps (unless the requirement says otherwise), with tests in each.
- When a mobile screen is done, compare it with its screenshot (`/check-design <screen>`).
- Keep commits small, one task per commit, message in the imperative ("Add recurring generation").
