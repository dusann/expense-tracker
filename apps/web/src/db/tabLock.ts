// One tab at a time owns the database (each tab keeps an in-memory copy, so two writers would
// overwrite each other's saves). Ownership is a Web Lock. Another tab's "Use here" asks the owner
// over a BroadcastChannel to save and let go; the lock then passes to the asking tab.
const LOCK = 'expense-tracker-db';
const CHANNEL = 'expense-tracker-db';

type Message = 'take-over';

export type TabLock = {
  /** Called when another tab takes over: save, close, and show "Open in another tab". */
  onTakeover: (handler: () => Promise<void>) => void;
};

const locksSupported = () => typeof navigator !== 'undefined' && 'locks' in navigator;

/**
 * Tries to own the database. `wait` = this tab asked for it ("Use here"): wait until the owner
 * lets go. Resolves to null when another tab owns it (and `wait` is false).
 */
export function acquireTabLock(wait: boolean): Promise<TabLock | null> {
  if (!locksSupported()) return Promise.resolve({ onTakeover: () => {} });
  return new Promise((resolve) => {
    void navigator.locks.request(LOCK, { ifAvailable: !wait }, (lock) => {
      if (!lock) {
        resolve(null);
        return undefined;
      }
      // Held until another tab asks for it.
      return new Promise<void>((release) => {
        const channel = new BroadcastChannel(CHANNEL);
        let handler: () => Promise<void> = async () => {};
        channel.onmessage = (event: MessageEvent<Message>) => {
          if (event.data !== 'take-over') return;
          channel.close();
          void handler().finally(release);
        };
        resolve({ onTakeover: (next) => (handler = next) });
      });
    });
  });
}

/** "Use here": ask the tab that owns the database to let go, then wait for the lock. */
export function requestTakeover(): Promise<TabLock | null> {
  if (locksSupported()) {
    const channel = new BroadcastChannel(CHANNEL);
    channel.postMessage('take-over' satisfies Message);
    channel.close();
  }
  return acquireTabLock(true);
}
