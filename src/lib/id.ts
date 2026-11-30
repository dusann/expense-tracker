import { randomUUID } from 'expo-crypto';

/** New primary key (UUID v4). */
export const newId = (): string => randomUUID();
