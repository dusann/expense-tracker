/**
 * Web: ask the browser not to evict this site's storage (the SQLite database lives there).
 * Best effort; browsers may grant it silently, ask the user, or decline.
 */
export function requestPersistentStorage(): void {
  void navigator.storage?.persist?.().catch(() => {});
}
