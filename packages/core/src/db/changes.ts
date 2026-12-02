// Tiny change feed: every repository write bumps the version, and screens re-query (useDbQuery).
let version = 0;
const listeners = new Set<() => void>();

export function subscribeDataChanges(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const getDataVersion = (): number => version;

export function notifyDataChanged(): void {
  version += 1;
  listeners.forEach((listener) => listener());
}
