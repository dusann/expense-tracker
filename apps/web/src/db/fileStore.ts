// The database file, kept in IndexedDB (one record). sql.js works on an in-memory copy; we write
// the whole file back after changes. A personal expense history is small (well under a few MB).
const DB_NAME = 'expense-tracker';
const STORE = 'files';
const KEY = 'expenses.db';

function openStore(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open browser storage'));
  });
}

function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  return openStore().then(
    (idb) =>
      new Promise<T>((resolve, reject) => {
        const tx = idb.transaction(STORE, mode);
        const request = action(tx.objectStore(STORE));
        tx.oncomplete = () => {
          idb.close();
          resolve(request.result);
        };
        tx.onerror = () => {
          idb.close();
          reject(tx.error ?? new Error('Browser storage failed'));
        };
      }),
  );
}

export const storageAvailable = () => typeof indexedDB !== 'undefined';

export async function loadDatabaseFile(): Promise<Uint8Array | undefined> {
  if (!storageAvailable()) return undefined;
  const value = await run<unknown>('readonly', (store) => store.get(KEY));
  return value instanceof Uint8Array ? value : undefined;
}

export async function saveDatabaseFile(bytes: Uint8Array): Promise<void> {
  if (!storageAvailable()) return;
  await run('readwrite', (store) => store.put(bytes, KEY));
}

/** Ask the browser not to evict this site's storage (best effort). */
export function requestPersistentStorage(): void {
  void navigator.storage?.persist?.().catch(() => {});
}
