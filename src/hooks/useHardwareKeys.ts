/** Physical-keyboard shortcuts. Native: no-op (see useHardwareKeys.web.ts). */
export type HardwareKeyHandler = (key: string) => boolean | void;

export function useHardwareKeys(_handler: HardwareKeyHandler): void {}
