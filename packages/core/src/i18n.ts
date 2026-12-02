// Languages (F11): English (default) and Serbian in Latin script. Messages live in ./messages,
// one file per area, shared by both apps. Amounts keep the sr-RS number format in every language.
import { create } from 'zustand';

import { type MessageKey, messages } from './i18n/messages';
import type { Language } from './i18n/types';

export type { Language } from './i18n/types';
export type { MessageKey } from './i18n/messages';

export const DEFAULT_LANGUAGE: Language = 'en';

/** Each language named in itself, for the picker. */
export const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'sr', label: 'Srpski' },
];

export function isLanguage(value: unknown): value is Language {
  return value === 'en' || value === 'sr';
}

function deviceLocale(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return 'en-US';
  }
}

/**
 * Locale for dates and plurals. English follows the device's English variant (so 12/24-hour time
 * and day order stay as the user knows them), or British English on a non-English device.
 */
export function localeFor(language: Language): string {
  if (language === 'sr') return 'sr-Latn-RS';
  const device = deviceLocale();
  return device.toLowerCase().startsWith('en') ? device : 'en-GB';
}

/** The language a locale belongs to (for date words like 'Today'). */
export function languageOf(locale: string): Language {
  return locale.toLowerCase().startsWith('sr') ? 'sr' : 'en';
}

export type TranslateParams = Record<string, string | number>;

/**
 * CLDR plural form for whole counts. Written out because Android's JavaScript engine (Hermes) has no
 * Intl.PluralRules: using it crashed every screen that shows a count (Settings first).
 * English: 1 → one. Serbian: 1, 21, 31… → one; 2–4, 22–24… → few; the rest (5–20, 25…) → other.
 */
export function pluralForm(language: Language, count: number): 'one' | 'few' | 'other' {
  const n = Math.abs(Math.trunc(count));
  if (language === 'en') return n === 1 && Number.isInteger(count) ? 'one' : 'other';
  if (!Number.isInteger(count)) return 'other';
  const last = n % 10;
  const lastTwo = n % 100;
  if (last === 1 && lastTwo !== 11) return 'one';
  if (last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14)) return 'few';
  return 'other';
}

/**
 * Text for a key; `{name}` placeholders are filled from params, plurals are picked by `count`.
 * In Serbian, `{name:gen}` / `{name:loc}` put month names in the value into that case.
 */
export function translate(language: Language, key: MessageKey, params?: TranslateParams): string {
  const message = messages[language][key] ?? messages.en[key] ?? key;
  let text: string;
  if (typeof message === 'string') text = message;
  else {
    const form = pluralForm(language, Number(params?.count ?? 0));
    text =
      (form === 'one' ? message.one : form === 'few' ? message.few : undefined) ?? message.other;
  }
  if (!params) return text;
  return text.replace(
    /\{(\w+)(?::(gen|loc))?\}/g,
    (match, name: string, grammaticalCase?: MonthCase) => {
      if (!(name in params)) return match;
      const value = String(params[name]);
      return grammaticalCase && language === 'sr' ? declineMonths(value, grammaticalCase) : value;
    },
  );
}

type MonthCase = 'gen' | 'loc';

/** Serbian month names: nominative (what Intl gives) → genitive ('od decembra') and locative ('u novembru'). */
const SERBIAN_MONTHS: Record<string, Record<MonthCase, string>> = {
  januar: { gen: 'januara', loc: 'januaru' },
  februar: { gen: 'februara', loc: 'februaru' },
  mart: { gen: 'marta', loc: 'martu' },
  april: { gen: 'aprila', loc: 'aprilu' },
  maj: { gen: 'maja', loc: 'maju' },
  jun: { gen: 'juna', loc: 'junu' },
  jul: { gen: 'jula', loc: 'julu' },
  avgust: { gen: 'avgusta', loc: 'avgustu' },
  septembar: { gen: 'septembra', loc: 'septembru' },
  oktobar: { gen: 'oktobra', loc: 'oktobru' },
  novembar: { gen: 'novembra', loc: 'novembru' },
  decembar: { gen: 'decembra', loc: 'decembru' },
};

/**
 * Puts the full month names inside a formatted value into a grammatical case, so a message can say
 * '{month:gen}' or '{date:loc}'. Other words (and short names like 'dec') are left as they are.
 */
export function declineMonths(value: string, grammaticalCase: MonthCase): string {
  return value.replace(/\p{L}+/gu, (word) => {
    const forms = SERBIAN_MONTHS[word.toLowerCase()];
    if (!forms) return word;
    const declined = forms[grammaticalCase];
    return word[0] === word[0]!.toUpperCase()
      ? declined[0]!.toUpperCase() + declined.slice(1)
      : declined;
  });
}

/** The language on screen. Apps set it from the database at startup (see db/language.ts). */
export const useLanguageStore = create<{ language: Language }>(() => ({
  language: DEFAULT_LANGUAGE,
}));

export function setCurrentLanguage(language: Language): void {
  useLanguageStore.setState({ language });
}

export function currentLanguage(): Language {
  return useLanguageStore.getState().language;
}

export function currentLocale(): string {
  return localeFor(currentLanguage());
}

/** Translate in the current language: for event handlers, toasts and other non-render code. */
export function t(key: MessageKey, params?: TranslateParams): string {
  return translate(currentLanguage(), key, params);
}

export type I18n = {
  language: Language;
  /** Pass to every date formatter on screen, so a language switch re-renders the dates too. */
  locale: string;
  t: (key: MessageKey, params?: TranslateParams) => string;
};

/** For components: re-renders when the language changes. */
export function useI18n(): I18n {
  const language = useLanguageStore((s) => s.language);
  return {
    language,
    locale: localeFor(language),
    t: (key, params) => translate(language, key, params),
  };
}
