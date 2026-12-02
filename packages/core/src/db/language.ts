// F11 language setting: stored like every other setting (so backups carry it) and mirrored into
// the i18n store that screens read.
import { DEFAULT_LANGUAGE, isLanguage, type Language, setCurrentLanguage } from '../i18n';

import { notifyDataChanged } from './changes';
import { getSetting, setSetting } from './repository';
import type { Db } from './types';

export function getLanguage(db: Db): Language {
  const value = getSetting(db, 'language');
  return isLanguage(value) ? value : DEFAULT_LANGUAGE;
}

export function setLanguage(db: Db, language: Language): void {
  setSetting(db, 'language', language);
  setCurrentLanguage(language);
  notifyDataChanged();
}

/** Puts the saved language on screen (startup, and after a restore replaced the settings). */
export function loadLanguage(db: Db): Language {
  const language = getLanguage(db);
  setCurrentLanguage(language);
  return language;
}
