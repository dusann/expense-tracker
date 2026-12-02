// Web: the database file opens in one tab at a time (an OPFS sync access handle is exclusive).
// "Use here" moves it: the new tab asks over a BroadcastChannel; the holder marks itself released
// and reloads (the reload frees the file lock and the released page doesn't open the database),
// says so, and the new tab reloads and opens it. Same API as tabHandover.ts.

const CHANNEL = 'expense-tracker-db';
const RELEASED = 'expense-tracker:released';
const TAKING_OVER = 'expense-tracker:taking-over';
/** If the holder never answers (an old version, a frozen tab), reload anyway and see. */
const ANSWER_TIMEOUT_MS = 2000;

type Message = 'take-over' | 'released';

function session(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function channel(): BroadcastChannel | null {
  return typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL) : null;
}

export function wasReleased(): boolean {
  return session()?.getItem(RELEASED) === '1';
}

export function isTakingOver(): boolean {
  const storage = session();
  const taking = storage?.getItem(TAKING_OVER) === '1';
  storage?.removeItem(TAKING_OVER);
  return taking;
}

export function listenForTakeover(): () => void {
  const bc = channel();
  if (!bc) return () => {};
  bc.onmessage = (event: MessageEvent<Message>) => {
    if (event.data !== 'take-over') return;
    session()?.setItem(RELEASED, '1');
    window.location.reload();
  };
  return () => bc.close();
}

export function announceReleased(): void {
  const bc = channel();
  bc?.postMessage('released' satisfies Message);
  bc?.close();
}

export function requestTakeover(): void {
  const storage = session();
  storage?.removeItem(RELEASED);
  storage?.setItem(TAKING_OVER, '1');
  const bc = channel();
  const reload = () => {
    bc?.close();
    window.location.reload();
  };
  if (!bc) return reload();
  const timer = setTimeout(reload, ANSWER_TIMEOUT_MS);
  bc.onmessage = (event: MessageEvent<Message>) => {
    if (event.data !== 'released') return;
    clearTimeout(timer);
    reload();
  };
  bc.postMessage('take-over' satisfies Message);
}

export const canTakeOver = true;
