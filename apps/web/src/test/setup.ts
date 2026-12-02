import '@testing-library/jest-dom/vitest';

// jsdom has no <dialog> methods; open/close by attribute is enough for tests.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.open = true;
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.open = false;
};
