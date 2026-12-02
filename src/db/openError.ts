// What to show when the database can't open. On web the usual causes have clear fixes.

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
): OpenErrorText {
  if (crossOriginIsolated === false) {
    // SQLite on web needs SharedArrayBuffer, which needs these headers (public/_headers on Cloudflare).
    return {
      title: 'This site can’t store data yet',
      message:
        'The web server must send the Cross-Origin-Opener-Policy: same-origin and ' +
        'Cross-Origin-Embedder-Policy: require-corp headers.',
      otherTab: false,
    };
  }
  if (error instanceof TabReleasedError) {
    return {
      title: 'Open in another tab',
      message: 'Expense Tracker moved to another tab. It works in one tab at a time.',
      otherTab: true,
    };
  }
  if (isLockedByAnotherTab(error)) {
    return {
      title: 'Already open in another tab',
      message:
        'Expense Tracker works in one tab at a time. Use it here, and the other tab lets it go.',
      otherTab: true,
    };
  }
  return { title: 'Could not open the database', message: error.message, otherTab: false };
}
