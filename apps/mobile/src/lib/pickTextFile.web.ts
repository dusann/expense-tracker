// Web: a hidden <input type="file">. Resolves to null if the dialog is dismissed.
import type { PickedTextFile } from './pickTextFile';

export type { PickedTextFile } from './pickTextFile';

export function pickTextFile(mimeTypes: string[]): Promise<PickedTextFile | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = [...mimeTypes, '.json'].join(',');
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then((text) => resolve({ name: file.name, text }), reject);
    });
    input.addEventListener('cancel', () => resolve(null));
    input.click();
  });
}
