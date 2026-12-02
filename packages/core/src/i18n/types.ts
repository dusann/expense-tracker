// Shapes shared by the message files and the translator.

export type Language = 'en' | 'sr';

/** Plain text, or plural forms picked by the `count` param (Serbian needs `few`: 2–4, 22–24…). */
export type Message = string | { one: string; few?: string; other: string };

/**
 * One area's messages in every language. TypeScript requires the Serbian side to have exactly the
 * English keys, so a missing or stray translation is a type error.
 */
export function defineMessages<const E extends Record<string, Message>>(
  en: E,
  sr: { [K in keyof E]: Message },
): { en: E; sr: { [K in keyof E]: Message } } {
  return { en, sr };
}
