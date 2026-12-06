# Requirements — Personal Expense Tracker

Version 1.0 · 30 November 2026 · Owner: Dušan

## 1. Overview

A personal, offline React Native app where adding an expense takes under 5 seconds: tap, type a price,
optionally pick a category, save. Home answers one question — "how much have I spent this month?" —
and a dashboard, a monthly history and an Excel export give the detail. Recurring monthly costs
(electricity, fuel, tax…) are added automatically at the start of each month.

**Goals**
- Fastest possible entry: the amount is the only required field.
- Monthly total visible the moment the app opens.
- Dashboard by category group with a Sum row; 12-month history.
- Recurring expenses generated automatically each month.
- Excel export with a structured summary, monthly matrix, entries and totals.

**Non-goals (v1)**
- No accounts, login, cloud sync or bank integration. (A single monthly budget was added later, F10; no per-category budgets.)
- No income tracking, no multiple users.
- Not published to app stores; built for one phone.

## 2. Features and acceptance criteria

### F1 — Quick add
- One tap (the round + in the middle of the tab bar, on every tab) opens a bottom sheet with the amount focused and a custom numeric keypad (0–9, decimal comma, backspace).
- Amount is required (> 0). Group chip, note and date are optional. Date defaults to now and can be changed.
- Group chips are one horizontal scrolling row; the last-used group is first. Nothing is selected by default.
- Save closes the sheet and shows a toast with **Undo** (5 s).
- Tapping an existing entry opens the same sheet in edit mode (with Delete).
- *Done when:* launch → saved expense takes ≤ 5 s and ≤ 4 taps for an amount like 1.250.

### F2 — Home / monthly total
- Shows the current month's total (confirmed expenses), a comparison with the same point of the previous month ("5% less than October so far"), and a month switcher (‹ November 2026 ›, next disabled for the current month).
- A second pill compares the month's total with the **12-month average** (the 12 months before it, from the first month with data, same rule as History): "17% above average". Tapping it (hovering on web) shows a tooltip with the whole comparison: "Average of the 12 months before: 12.000 RSD a month. This month so far: 14.000 RSD, 17% above." Hidden when there are no earlier months with data.
- While generated recurring entries still need an amount, a single line sits under the comparison ("↻ 2 recurring need an amount ›"). Tap → a sheet listing them; tapping one opens it to enter the amount, and a link goes to the Recurring expenses screen. Nothing shows once every entry has an amount.
- Shows the latest 4 entries with "See all" → Entries.
- Tapping the total opens the Dashboard.
- Under the pills, the month's **budget** (F10): "62% of budget" with "45.000 left" over a progress bar, or "Over budget" with "5.000 over" in red. Without a budget, a "Set a monthly budget" link. Either opens the budget sheet for the selected month.

### F3 — Entries
- List grouped by day, newest first, each day header shows the day total.
- Filter chips: All + each group. Tap a row to edit; swipe left to reveal **Delete**, then Undo toast.
- Rows show the group colour dot, group (or subcategory) name, note · time, amount.

### F4 — Dashboard (Month)
- Month | History segmented control at the top.
- Donut chart by group with the month total in the centre.
- Group list sorted by amount: colour dot, name, % of total, amount, ending in a **Sum** row.
- Tapping a group opens Entries filtered to it (subcategory breakdown is a v2 nicety).
- Daily spending bar chart for the month, today's bar highlighted, average per day shown.

### F5 — Categories (two levels)
- **Categories** (called *groups* in the code and data model) are the main level, each with its own colour. **Subcategories** are optional children that inherit their category's colour. The app always says "category" and "subcategory", never "group".
- Manage in Settings: add, rename, recolour (groups), reorder, archive. Archived categories are hidden from chips but kept for history.
- Expenses without a category show as "Uncategorized" (grey outline dot).
- Defaults: see §3.

### F6 — Excel export
- Settings → Export to Excel opens a sheet: period = This month / Custom range / All time.
- Shows what the workbook contains and the file name, then **Export and share** writes the .xlsx and opens the system share sheet.
- Workbook spec: §6.

### F7 — Monthly history
- Dashboard → History: the current year, January to now, as bars (current month highlighted), a dashed line at the monthly average, and the average value. A period picker switches to **All time** (every month since the first expense; long charts label only the first and last month).
- Month list: name, total, change vs. previous month (arrow + %; "so far" on the current month). Tap → that month in the Dashboard.
- Category filter ("All categories" dropdown) shows one group's trend.

### F8 — Recurring expenses
- A **template** of recurring items: name, amount (fixed or *varies*), group (default Recurring Expenses), category within the group.
- Settings → Recurring expenses lists the template grouped by category with subtotals and the monthly total. Single-item categories show only the category row.
- Items can be added, edited, paused or deleted. Paused items show a "Paused" tag and are skipped.
- On the first app open of each month, every active item is added as an expense dated the month's first day (§5).
- *Varies* items are added with status `needs_amount` and amount 0; they are excluded from totals and listed on Home until the amount is filled in.
- A new item starts next month, unless "Also add to <current month>" is switched on.
- Editing a generated entry never changes the template; editing the template never changes existing entries.

### F9 — Trips (added 30 Nov 2026)
- A **trip** is a tag on expenses, next to their normal category (an expense can be Going Out *and* "Greece 2026").
- Start a trip with a name (Settings → Trips → Start a trip). Only one trip is active; starting another ends it.
- While a trip is active, the Add sheet tags new expenses with it by default (removable per expense); Home shows a
  banner with the trip's total so far. Editing an expense can add or remove its trip.
- Trip spending counts in the month like any other expense; nothing is double-counted.
- Trip screen: total, days, average per day, breakdown by group (with %), and its entries by day. End, rename or delete
  a trip; deleting it keeps the expenses and only removes the tag.
- Entries rows show the trip name; the Excel Entries sheet has a Trip column; backups include trips.

- Manage categories · Recurring expenses · Currency (default RSD) · Month starts on (day 1–28, default 1) · Export to Excel · Back up to file (JSON) · Restore from backup · version line ("Data stays on this phone").

### F10 — Monthly budget (added 2 Dec 2026)
- One budget for all spending in a month (not per category), set from Home in a sheet ("Monthly budget", amount, Save, Remove budget).
- A budget set for a month applies to that month and every later month until another month changes it, so it's entered once. Earlier months keep theirs; removing it means "no budget from this month on".
- Compared with the month's total (confirmed expenses, recurring included). Backups include budgets (format 3; formats 1 and 2 still restore).

### F11 — Language (added 2 Dec 2026)
- Settings → Preferences → Language: **English** (default) or **Srpski** (Serbian, Latin script). Both apps; the screen switches at once.
- Everything the app writes follows the language: screens, toasts, accessibility labels, dates and month names (`sr-Latn-RS`), and the Excel export (sheet names, titles, headers).
- Not translated: category, subcategory and trip names and notes (the user's own data, seeded categories included), currency codes. Amounts keep the sr-RS format (130.200) in both languages.
- Stored as the `language` setting, so backups carry it; restoring a backup without it means English.

### F12 — Add an expense by scanning a receipt (added 2 Dec 2026)
- Every Serbian fiscal receipt has a QR code with a verification link (`https://suf.purs.gov.rs/v/?vl=…`).
  Its payload holds the exact **total** and the **date and time** of the purchase, so the app reads it
  **offline, on the device**; the link is never opened.
- Android: a smaller round **camera button** floats bottom-right above the tab bar (the + stays). It opens a
  full-screen camera with a torch toggle, "Enter manually", and a camera-permission screen. Web: a
  "Scan receipt" button under "Add expense": choose or drop a photo, or use the webcam.
- Web: a good receipt opens the add dialog with the amount and date filled in and the line
  "From receipt · {date}"; the user picks a category and saves. Android: a good receipt is **saved at
  once** and shows the success screen (F14), from the camera button and from the widget alike (decided
  6 Dec). The category chosen for a shop is remembered and pre-selected for that shop's next receipt.
- A receipt from a shop with no remembered category starts in the **receipt category**: **Other** by
  default, changeable in Settings → Preferences → Receipt category (any active group, or
  Uncategorized). It is stored as the `receipt_category_id` setting (`''` = Uncategorized). Until one
  is chosen, it is the active group named "Other", if there is one. A chosen group that is later
  archived means Uncategorized. (Added 3 Dec 2026.)
- Changing the category of a scanned expense later (editing it) also remembers it for that shop.
- Scanning a receipt that is already added (not deleted) shows "This receipt is already added" with Open
  (edit that expense) and saves nothing.
- Refunds, proformas, training receipts and copies are refused with a reason; so is any other QR code.
- Android, a receipt that won't read (added 7 Dec 2026): after a misread, or 8 seconds with nothing read,
  the hint gives tips ("Hard to read? Flatten the receipt, fill the frame with the QR code, or take a
  photo") and a **Take a photo** button appears above Enter manually. It reads the QR code from one
  full-resolution photo (the live scan uses ~720p frames for speed), then deletes the photo. No QR code in
  it says so and scanning goes on.
- Backups include the receipt reference and the remembered shops (format 4; formats 1–3 still restore).
- Later: read the shop name and items from the receipt into the note.

### F13 — Support the app (added 2 Dec 2026)
- The ♥ on Home (Android) and on Overview (web) opens "Support the app": a short line, the author's
  **NBS IPS QR code** for a **200 RSD** donation (scan with any Serbian bank app), and the same payment as
  text (account, recipient, amount) for someone on the phone showing the code. Nothing is sent anywhere.
- The QR image is the author's own (`support-qr.png` in each app); its text is in core `support/ips.ts`
  (`SUPPORT_IPS`), from which the account and amount lines are read. Both are public in the repo and apps.

### F14 — Home-screen widgets (Android, added 3 Dec 2026)
- Two 1×1 widgets in the launcher's widget list (Android only; the web has none):
  - **Quick add** (a green round +): opens the new-expense sheet (`expensetracker://add`).
  - **Scan receipt** (a white round camera): opens the camera in **quick mode**
    (`expensetracker://scan?quick=1`).
- Quick mode needs two touches: the widget, then Close. The first good receipt is **saved at once**,
  with no sheet: its amount and date, the shop's category (else the receipt category, F12) and the active
  trip. The success screen ("Receipt added" / "Račun je dodat") shows:
  - the amount (large, in the middle of the screen) and the receipt's date and time
  - one category button ("● Food ⌄") that opens the list of groups (and Uncategorized); picking one moves
    the receipt there at once and teaches the shop (F12). (Layout B2, decided 7 Dec.)
  - that group's total for the receipt's month ("Food this month: 21.610 RSD"; another month:
    "Food, November: …"), which follows the selection
  - **Scan another receipt** (outline button): the camera again; the receipt on screen stays saved.
    No list of the receipts scanned so far (decided 6 Dec).
  - **Edit** opens the expense; **Undo** removes it and opens the camera again.
  - At the bottom, the strongest buttons: from the widget, **Open app** (green) goes to Home and **Close**
    (dark) closes the app, back to the home screen (Android Back does the same); from the app's camera
    button, one **Back to app** goes back to where the camera was opened (decided 7 Dec).
  - A receipt that is already added saves nothing: the "already added" line, Scan another receipt and Open.
- The camera button in the app uses the same success screen (it saves at once too); only the exit
  buttons differ. On the web, Scan receipt still opens the filled-in dialog (F12).
- Opened from a widget, the sheet or camera sits over Home, so closing it shows Home.
- Widget names follow the phone's language (English, or Serbian Latin), since the launcher can't read
  the app's language setting.

## 3. Default data (see `design/seed-data.json`)

| Group | Colour | Subcategories |
| --- | --- | --- |
| Recurring Expenses | Violet `#7C5CD6` | Utilities, Transport, Tax, Bank fees, Fitness |
| Going Out | Orange `#F08C3A` | — |
| Food | Green `#2F9E5B` | — |
| Home | Blue `#3E7BD9` | — |
| Stuff/Gifts | Pink `#E05297` | — |
| Trips | Teal `#14A3B8` | — |
| Other | Grey `#A3ACA8` | — |

**First launch is clean** (changed 2 Dec 2026): the categories above and the settings (RSD, month starts on
day 1), and **no recurring expenses**; the user adds their own. (Until then the seed had a sample template of
seven items, 14.000 RSD a month; the tests still use it, from `packages/core/src/db/test-seed.ts`.)

**Food/Home split** (2 Dec 2026): installs from before get Food/Home renamed to Food (its expenses stay
there) and a new Home group after it, once, by migration 0004. Skipped if a Food or Home group exists.

## 4. Data model (SQLite)

```sql
CREATE TABLE categories (
  id          TEXT PRIMARY KEY,              -- UUID
  name        TEXT NOT NULL,
  parent_id   TEXT REFERENCES categories(id),-- NULL = group, set = subcategory
  color       TEXT,                          -- hex, groups only; children inherit
  icon        TEXT,                          -- icon name (Lucide-style)
  sort_order  INTEGER NOT NULL DEFAULT 0,
  archived    INTEGER NOT NULL DEFAULT 0
);
-- Name must be unique within a parent: enforce in the repository (SQLite UNIQUE ignores NULL parents).

CREATE TABLE recurring_expenses (
  id                    TEXT PRIMARY KEY,
  name                  TEXT NOT NULL,
  default_amount_minor  INTEGER,             -- NULL = varies
  category_id           TEXT NOT NULL REFERENCES categories(id),
  active                INTEGER NOT NULL DEFAULT 1,
  sort_order            INTEGER NOT NULL DEFAULT 0,
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL
);

CREATE TABLE expenses (
  id               TEXT PRIMARY KEY,
  amount_minor     INTEGER NOT NULL CHECK (amount_minor >= 0),  -- 1.250,50 RSD → 125050
  currency         TEXT NOT NULL DEFAULT 'RSD',
  category_id      TEXT REFERENCES categories(id),              -- NULL = Uncategorized
  note             TEXT,
  spent_at         TEXT NOT NULL,                               -- ISO local date-time
  recurring_id     TEXT REFERENCES recurring_expenses(id),
  recurring_month  TEXT,                                        -- 'YYYY-MM' period key
  status           TEXT NOT NULL DEFAULT 'confirmed'
                   CHECK (status IN ('confirmed', 'needs_amount')),
  receipt_ref      TEXT,                                        -- F12: 'requestedBy-signedBy-totalCounter'
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  deleted_at       TEXT                                         -- soft delete
);
CREATE UNIQUE INDEX ux_expenses_recurring ON expenses(recurring_id, recurring_month)
  WHERE recurring_id IS NOT NULL;
CREATE INDEX ix_expenses_spent_at ON expenses(spent_at);
CREATE INDEX ix_expenses_category ON expenses(category_id, spent_at);
CREATE INDEX ix_expenses_receipt ON expenses(receipt_ref);

CREATE TABLE trips (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  started_at  TEXT NOT NULL,                 -- ISO local date-time
  ended_at    TEXT,                          -- NULL = active (at most one)
  created_at  TEXT NOT NULL
);
-- expenses.trip_id TEXT REFERENCES trips(id)  -- NULL = not on a trip (F9)

CREATE TABLE budgets (                       -- F10
  month         TEXT PRIMARY KEY,            -- 'YYYY-MM'; applies from this month until a later row
  amount_minor  INTEGER CHECK (amount_minor IS NULL OR amount_minor > 0),  -- NULL = no budget
  updated_at    TEXT NOT NULL
);

CREATE TABLE receipt_shops (                 -- F12: last category chosen for a shop's receipts
  shop_id      TEXT PRIMARY KEY,             -- the receipt's requestedBy (shop's fiscal device)
  category_id  TEXT REFERENCES categories(id),  -- NULL = Uncategorized
  updated_at   TEXT NOT NULL
);

CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- keys: currency, month_start_day, last_category_id, last_generated_month, schema_version, last_backup_at, language,
--       receipt_category_id (F12)
```

**Totals:** `SUM(amount_minor)` over expenses with `deleted_at IS NULL AND status = 'confirmed'` in the period.
A group's total includes its subcategories' expenses.

## 5. Business rules

**Month period.** With `month_start_day = N`, period `YYYY-MM` runs from day N of that month (00:00)
to day N of the next month (exclusive). N is limited to 1–28 so every month has that day.

**Recurring generation** (`src/domain/recurring.ts`, pure + tested):
1. On app start and when the app returns to the foreground, compute the current period key.
2. For each period after `last_generated_month` up to the current one (at most 12 back-filled):
   for each active template item insert an expense with `recurring_id`, `recurring_month`,
   `spent_at` = period start, `category_id` = item's category, note = item name, and
   - fixed amount → `amount_minor` = default, `status` = confirmed
   - varies → `amount_minor` = 0, `status` = needs_amount
   using `INSERT OR IGNORE` (the unique index makes reruns safe).
3. Set `last_generated_month` to the current period. First launch: generate for the current period only.
4. Filling in a `needs_amount` entry sets the amount and `status = confirmed`.
5. "Also add to current month" on a new item runs step 2 for that item and the current period immediately.

**Comparison with last month** ("x% less/more than October so far"): current period total up to now vs.
previous period total up to the same day offset. Hide when the previous period has no data.

**Undo.** Delete = set `deleted_at`; Undo clears it. Purge rows deleted more than 30 days ago on start.

## 6. Excel export

One .xlsx, three sheets. Every total is a live formula (SUM/SUMIFS) over the Entries sheet, so edits in Excel update all totals.
File name: `expenses_2026-11.xlsx` (month) or `expenses_2026-01-01_2026-11-30.xlsx` (range / all time).

| Sheet | Content | Totals |
| --- | --- | --- |
| 1. Summary | Header: period, export date, currency. KPIs: total spent, entries, average per day, largest expense, top category. Table by category, each followed by its subcategories (indented): Category · Amount · % of total · Entries. Recurring Expenses also shows planned (template) vs. actual. | **Sum** row; % column = 100%; groups sorted by amount desc. |
| 2. Monthly | Months (rows) × categories (columns). | Row total per month, column total per category, grand total bottom-right. |
| 3. Entries | Date · Time · Amount · Category · Subcategory · Note · Month (helper, e.g. 2026-11). Confirmed only. | Total row; AutoFilter on the header. |

Formatting: bold header rows with fill, frozen top row, fitted column widths, amounts `#,##0.00` with the
currency in the header ("Amount (RSD)"), real Excel dates, percentages `0.0%`.
Out of scope v1: native Excel charts (tables are laid out so a chart can be added in two clicks).

## 7. Non-functional requirements

| Area | Requirement |
| --- | --- |
| Speed | Cold start to Home < 2 s; dashboard renders < 300 ms with 10,000 entries |
| Offline | Works fully without network; no backend, no account |
| Data safety | Soft delete + Undo; JSON backup/restore; remind to back up if none in 30 days |
| Privacy | Data stays on the device; no analytics or tracking SDKs |
| Formatting | sr-RS number format (130.200, 1.250,50) in every language; currency configurable |
| Language | English (default) or Serbian (Latin script), F11 |
| UI | Light mode as designed; dark mode derived from tokens later; tap targets ≥ 44 pt |
| Platforms | Android app (sideloaded APK) and a desktop web app (data kept in that browser); iOS optional |

## 8. Later (not v1)
Home-screen widget / quick action for one-tap add · budgets per group · subcategory
drill-down on the dashboard · multiple currencies · optional cloud backup.

**Idea (7 Dec 2026, undecided): make the scan result match manual entry.** The screen after a scan (F12/F14,
layout B2) and the Add sheet show the same things (amount, category, date) in different ways. Options drawn:
- **A**: the scan result copies the Add sheet: the "✓ Receipt added" header where "New expense" is, the amount
  at the top, the same category chip row (same order, last-used first, scrolled to the selected one; tap
  again for Uncategorized; same "Category (optional)" label), Note and Date fields; the keypad's place
  holds Undo, Scan another receipt and Open app / Close. The amount is no longer centred (undoes B2).
- **B**: manual Save ends on the same success screen ("Expense added", Add another / Done); one more tap
  per manual entry, against the under-5-seconds goal.
- **C**: keep B2 (amount centred) and borrow the Add sheet's chip row and Note and Date fields, in the same
  order as manual entry.
Not chosen: the Add sheet taking B2's one category button (two taps instead of one).
