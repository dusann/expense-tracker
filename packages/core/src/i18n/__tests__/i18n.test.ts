import { createBackup, parseBackup, restoreBackup } from '../../db/backup';
import { getLanguage, setLanguage } from '../../db/language';
import { prepareDatabase } from '../../db/startup';
import { createTestDb } from '../../db/test-db';
import { formatDayHeader, formatPeriodLabel, formatWhen, ordinal } from '../../lib/dates';
import {
  currentLanguage,
  declineMonths,
  localeFor,
  pluralForm,
  setCurrentLanguage,
  t,
  translate,
} from '../../i18n';
import { messages } from '../messages';

afterEach(() => setCurrentLanguage('en'));

it('has a Serbian text for every English one, none empty', () => {
  expect(Object.keys(messages.sr).sort()).toEqual(Object.keys(messages.en).sort());
  for (const [key, message] of Object.entries(messages.sr)) {
    const forms = typeof message === 'string' ? [message] : Object.values(message);
    for (const form of forms) expect([key, form.trim().length > 0]).toEqual([key, true]);
  }
});

it('fills placeholders and picks plural forms per language', () => {
  expect(translate('en', 'common.perMonth', { amount: '14.000 RSD' })).toBe('14.000 RSD / month');
  expect(translate('en', 'common.entries', { count: 1 })).toBe('1 entry');
  expect(translate('en', 'common.entries', { count: 5 })).toBe('5 entries');
  expect(translate('sr', 'common.days', { count: 1 })).toBe('1 dan');
  expect(translate('sr', 'common.days', { count: 21 })).toBe('21 dan');
  expect(translate('sr', 'common.days', { count: 3 })).toBe('3 dana');
  expect(translate('sr', 'common.days', { count: 11 })).toBe('11 dana');
});

it('picks plural forms like Intl.PluralRules, without it (Android has none)', () => {
  for (let n = 0; n <= 250; n++) {
    expect([n, pluralForm('en', n)]).toEqual([n, new Intl.PluralRules('en').select(n)]);
    expect([n, pluralForm('sr', n)]).toEqual([n, new Intl.PluralRules('sr-Latn-RS').select(n)]);
  }

  const intl = Intl as { PluralRules?: typeof Intl.PluralRules };
  const PluralRules = intl.PluralRules;
  delete intl.PluralRules; // as on Hermes
  try {
    expect(translate('en', 'settings.categoryCount', { count: 7 })).toBe('7 categories');
    expect(translate('sr', 'common.entries', { count: 22 })).toBe('22 unosa');
    expect(translate('sr', 'common.entries', { count: 21 })).toBe('21 unos');
  } finally {
    intl.PluralRules = PluralRules;
  }
});

it('formats dates in the chosen language', () => {
  const now = new Date(2026, 11, 2, 15, 0);
  expect(formatDayHeader('2026-12-02', now)).toBe('Today');
  setCurrentLanguage('sr');
  expect(t('common.save')).toBe('Sačuvaj');
  expect(formatDayHeader('2026-12-02', now)).toBe('Danas');
  expect(formatDayHeader('2026-12-01', now)).toBe('Juče');
  expect(formatWhen('2026-12-02T09:05:00', now)).toBe('Danas, 09:05');
  expect(formatPeriodLabel('2026-12')).toMatch(/^decembar 2026/);
  expect(ordinal(1)).toBe('1.');
  expect(localeFor('sr')).toBe('sr-Latn-RS');
});

it('keeps the language as a setting that backups carry', async () => {
  const db = await createTestDb();
  await prepareDatabase(db);
  expect(getLanguage(db)).toBe('en');
  setLanguage(db, 'sr');
  expect(currentLanguage()).toBe('sr');
  const backup = parseBackup(JSON.stringify(createBackup(db)));

  const fresh = await createTestDb();
  await prepareDatabase(fresh);
  setCurrentLanguage('en');
  restoreBackup(fresh, backup);
  expect(getLanguage(fresh)).toBe('sr');
  expect(currentLanguage()).toBe('sr');
});

it('puts Serbian month names into the case a sentence needs', () => {
  expect(declineMonths('decembar 2026.', 'gen')).toBe('decembra 2026.');
  expect(declineMonths('1. januar', 'gen')).toBe('1. januara');
  expect(declineMonths('Novembar', 'loc')).toBe('Novembru');
  expect(declineMonths('10. dec', 'gen')).toBe('10. dec');
  expect(translate('sr', 'expense.noBudgetFrom', { month: 'decembar' })).toBe(
    'Bez budžeta od decembra',
  );
  expect(translate('sr', 'overview.sameAs', { month: 'novembar' })).toBe('Isto kao u novembru');
  // English ignores the case marker.
  expect(translate('en', 'expense.noBudgetFrom', { month: 'December' })).toMatch(/December/);
});
