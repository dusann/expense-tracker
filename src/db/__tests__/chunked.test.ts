import { readInChunks } from '../chunked';

it('reads every row across pages, including an exact multiple of the page size', () => {
  const rows = Array.from({ length: 2500 }, (_, i) => i);
  const calls: number[] = [];
  const read = (limit: number, offset: number) => {
    calls.push(offset);
    return rows.slice(offset, offset + limit);
  };
  expect(readInChunks(read, 1000)).toEqual(rows);
  expect(calls).toEqual([0, 1000, 2000]);
  expect(readInChunks((l, o) => rows.slice(0, 2000).slice(o, o + l), 1000)).toHaveLength(2000);
  expect(readInChunks(() => [], 1000)).toEqual([]);
});
