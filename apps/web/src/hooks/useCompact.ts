// Phone-sized window (or a narrow desktop window): the shell swaps the sidebar for the Android app's
// layout (bottom tab bar with the round +, floating scan button). Follows resizes and rotation.
import { desktop } from '@expense-tracker/core/theme/tokens';
import { useSyncExternalStore } from 'react';

const QUERY = `(max-width: ${desktop.compactBreakpoint}px)`;

function media(): MediaQueryList | undefined {
  return typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(QUERY) : undefined;
}

function subscribe(onChange: () => void) {
  const list = media();
  list?.addEventListener('change', onChange);
  return () => list?.removeEventListener('change', onChange);
}

export function useCompact(): boolean {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false);
}
