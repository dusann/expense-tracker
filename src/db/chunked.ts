/**
 * Reads a query in pages and concatenates them. On web, expo-sqlite caps one synchronous result at
 * about 1 MB, so unbounded reads (all expenses for export or backup) must be split. Pass a reader
 * that applies `limit` / `offset` with a stable order.
 */
export function readInChunks<T>(read: (limit: number, offset: number) => T[], size = 1000): T[] {
  const all: T[] = [];
  for (let offset = 0; ; offset += size) {
    const page = read(size, offset);
    all.push(...page);
    if (page.length < size) return all;
  }
}
