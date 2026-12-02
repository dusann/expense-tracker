// Native: one app instance, so there is never another tab to hand the database to.
// (Web: tabHandover.web.ts.)

/** This tab gave the database to another tab and must not open it. */
export function wasReleased(): boolean {
  return false;
}

/** This tab just asked another tab for the database (open retries while it lets go). */
export function isTakingOver(): boolean {
  return false;
}

/** While this tab holds the database: let it go when another tab asks. Returns the unsubscribe. */
export function listenForTakeover(): () => void {
  return () => {};
}

/** Tell the tab that asked that this one has let go. */
export function announceReleased(): void {}

/** "Use here": ask the tab holding the database to let go, then reload this one. */
export function requestTakeover(): void {}

export const canTakeOver = false;
