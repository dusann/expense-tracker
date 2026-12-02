import { useEffect, useRef } from 'react';

import type { HardwareKeyHandler } from './useHardwareKeys';

export type { HardwareKeyHandler } from './useHardwareKeys';

const isTextField = (el: HTMLElement) =>
  el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);

const isControl = (el: HTMLElement) =>
  ['BUTTON', 'A'].includes(el.tagName) || ['button', 'link', 'tab'].includes(el.role ?? '');

// How focus last moved. (:focus-visible can't tell: Chrome turns it on at the first key press.)
let navigatingByKeyboard = false;
if (typeof window !== 'undefined') {
  window.addEventListener('keydown', (e) => e.key === 'Tab' && (navigatingByKeyboard = true), true);
  window.addEventListener('pointerdown', () => (navigatingByKeyboard = false), true);
}

/**
 * Web: forwards keydown (e.g. '1', ',', 'Backspace', 'Enter', 'Escape') to the handler, except while
 * the user types in a text field (Escape always passes) or presses Enter on a control they tabbed
 * to. Return true when handled: the event then goes no further (a mouse-focused chip won't toggle).
 */
export function useHardwareKeys(handler: HardwareKeyHandler): void {
  const latest = useRef(handler);
  useEffect(() => {
    latest.current = handler;
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target && e.key !== 'Escape' && isTextField(target)) return;
      if (target && e.key === 'Enter' && navigatingByKeyboard && isControl(target)) return;
      if (latest.current(e.key) === true) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener('keydown', onKeyDown, true); // capture: before the focused element
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);
}
