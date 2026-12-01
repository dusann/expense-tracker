// What to show when the database can't open. On web the two usual causes have clear fixes.

export type OpenErrorText = { title: string; message: string };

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
    };
  }
  // The database file can only be opened by one tab at a time (OPFS access handle).
  if (/createSyncAccessHandle|NoModificationAllowed|Access Handle/i.test(error.message)) {
    return {
      title: 'Already open in another tab',
      message:
        'Expense Tracker works in one tab at a time. Close the other tab, then reload this one.',
    };
  }
  return { title: 'Could not open the database', message: error.message };
}
