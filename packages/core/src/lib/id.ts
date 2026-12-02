// New primary keys (UUID v4). Browsers and Node have crypto.randomUUID; React Native doesn't,
// so the mobile app plugs in expo-crypto's with setIdGenerator() at startup.
let generate: () => string = () => globalThis.crypto.randomUUID();

export function setIdGenerator(next: () => string): void {
  generate = next;
}

export const newId = (): string => generate();
