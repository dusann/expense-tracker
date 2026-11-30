import type { PropsWithChildren } from 'react';

/** Native: the app fills the screen. See AppFrame.web.tsx for the browser layout. */
export function AppFrame({ children }: PropsWithChildren) {
  return children;
}
