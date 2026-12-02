// What to show when the database can't open. On web the usual causes have clear fixes.
import { currentLanguage, type Language, translate } from '@expense-tracker/core/i18n';

export type OpenErrorText = {
  title: string;
  message: string;
  /** Another tab has the database: offer "Use here" (web). */
  otherTab: boolean;
};

/** This tab handed the database to another one ("Use here" there). */
export class TabReleasedError extends Error {
  constructor() {
    super('The database moved to another tab');
  }
}

/** The database file is open in another tab (OPFS sync access handles are exclusive). */
export function isLockedByAnotherTab(error: unknown): boolean {
  return (
    error instanceof Error &&
    /createSyncAccessHandle|NoModificationAllowed|Access Handle/i.test(error.message)
  );
}

export function describeOpenError(
  error: Error,
  /** `globalThis.crossOriginIsolated` on web; undefined on native. */
  crossOriginIsolated?: boolean,
  /** Screens pass the language on screen, so a switch re-renders the text. */
  language: Language = currentLanguage(),
): OpenErrorText {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);
  if (crossOriginIsolated === false) {
    // SQLite on web needs SharedArrayBuffer, which needs these headers (public/_headers on Cloudflare).
    return {
      title: t('shell.notIsolatedTitle'),
      message: t('shell.notIsolatedMessage'),
      otherTab: false,
    };
  }
  if (error instanceof TabReleasedError) {
    return { title: t('shell.openElsewhere'), message: t('shell.movedMessage'), otherTab: true };
  }
  if (isLockedByAnotherTab(error)) {
    return { title: t('shell.alreadyOpen'), message: t('shell.lockedMessage'), otherTab: true };
  }
  return { title: t('shell.couldNotOpenDatabase'), message: error.message, otherTab: false };
}
