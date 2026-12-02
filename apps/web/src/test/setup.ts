import '@testing-library/jest-dom/vitest';

import { setCurrentLanguage } from '@expense-tracker/core/i18n';

// Every test starts in English (the default); a test that switches to Serbian doesn't leak.
afterEach(() => setCurrentLanguage('en'));

// jsdom has no <dialog> methods; open/close by attribute is enough for tests.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
};
